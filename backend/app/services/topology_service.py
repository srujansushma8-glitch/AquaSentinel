"""Ward, pipeline node, and pipe connection query services."""

from __future__ import annotations

import json

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Incident, PipelineEdge, PipelineNode, SensorReading, Ward
from app.schemas.topology import (
    LatestReadingSnapshot,
    LatLng,
    PipeConnectionOut,
    PipelineNodeOut,
    SensorsResponse,
    SensorsSummary,
    WardSummary,
    WardsResponse,
)


def build_ward_summary(
    ward: Ward,
    node_count: int,
    active_incident_count: int,
) -> WardSummary:
    """Convert ORM Ward plus aggregate counters into WardSummary schema."""
    return WardSummary(
        id=ward.id,
        code=ward.code,
        name=ward.name,
        population=ward.population,
        vulnerability_index=ward.vulnerability_index,
        critical_facilities_count=ward.critical_facilities_count,
        centroid=LatLng(lat=ward.centroid_lat, lng=ward.centroid_lng),
        boundary_geojson=json.loads(ward.boundary_geojson_json),
        monitored_nodes_count=node_count,
        active_incidents_count=active_incident_count,
    )


def list_wards(db: Session, data_source: str) -> WardsResponse:
    """Return all wards with monitored node counts and open leak incident counts."""
    wards = db.scalars(select(Ward).order_by(Ward.code.asc())).all()

    node_counts = dict(
        db.execute(
            select(PipelineNode.ward_id, func.count(PipelineNode.id)).group_by(
                PipelineNode.ward_id
            )
        ).all()
    )
    incident_counts = dict(
        db.execute(
            select(Incident.ward_id, func.count(Incident.id))
            .where(Incident.status != "resolved")
            .group_by(Incident.ward_id)
        ).all()
    )

    items = [
        build_ward_summary(
            w,
            int(node_counts.get(w.id, 0)),
            int(incident_counts.get(w.id, 0)),
        )
        for w in wards
    ]
    return WardsResponse(data_source=data_source, wards=items)


def list_sensors(
    db: Session,
    data_source: str,
    ward_id: str | None = None,
    status: str | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> SensorsResponse:
    """Return pipeline nodes, connections, and each node's latest reading without N+1 queries."""
    ward_names = dict(db.execute(select(Ward.id, Ward.name)).all())

    node_stmt = select(PipelineNode).order_by(PipelineNode.id.asc())
    if ward_id:
        node_stmt = node_stmt.where(PipelineNode.ward_id == ward_id)
    if status:
        node_stmt = node_stmt.where(PipelineNode.sensor_status == status)
    nodes = db.scalars(node_stmt).all()

    ranked_subq = select(
        SensorReading.id.label("reading_id"),
        func.row_number()
        .over(
            partition_by=SensorReading.node_id,
            order_by=(
                SensorReading.observed_at.desc(),
                SensorReading.sequence_no.desc(),
                SensorReading.id.desc(),
            ),
        )
        .label("rn"),
    ).subquery()

    latest_readings_rows = db.scalars(
        select(SensorReading)
        .join(ranked_subq, SensorReading.id == ranked_subq.c.reading_id)
        .where(ranked_subq.c.rn == 1)
    ).all()
    latest_by_node = {r.node_id: r for r in latest_readings_rows}

    active_leak_nodes = set(
        db.scalars(
            select(Incident.node_id).where(Incident.status != "resolved")
        ).all()
    )

    node_outs: list[PipelineNodeOut] = []
    for n in nodes:
        latest = latest_by_node.get(n.id)
        snapshot = (
            LatestReadingSnapshot(
                event_id=latest.event_id,
                flow_lps=latest.flow_lps,
                pressure_bar=latest.pressure_bar,
                status=latest.status,
                is_abnormal=latest.is_abnormal,
                anomaly_reason=latest.anomaly_reason,
                observed_at=latest.observed_at,
            )
            if latest is not None
            else None
        )
        node_outs.append(
            PipelineNodeOut(
                id=n.id,
                name=n.name,
                node_type=n.node_type,  # type: ignore[arg-type]
                ward_id=n.ward_id,
                ward_name=ward_names.get(n.ward_id, n.ward_id),
                lat=n.lat,
                lng=n.lng,
                elevation_m=n.elevation_m,
                sensor_status=n.sensor_status,  # type: ignore[arg-type]
                has_active_leak=n.id in active_leak_nodes,
                last_seen_at=n.last_seen_at,
                latest_reading=snapshot,
            )
        )

    visible_node_ids = {n.id for n in node_outs}
    all_edges = db.scalars(select(PipelineEdge).order_by(PipelineEdge.id.asc())).all()
    filtered_edges = [
        PipeConnectionOut(
            id=e.id,
            from_node_id=e.from_node_id,
            to_node_id=e.to_node_id,
            diameter_mm=e.diameter_mm,
            material=e.material,
            length_m=e.length_m,
            status=e.status,  # type: ignore[arg-type]
        )
        for e in all_edges
        if (not ward_id)
        or (e.from_node_id in visible_node_ids and e.to_node_id in visible_node_ids)
    ]

    summary = SensorsSummary(
        total_nodes=len(node_outs),
        online_nodes=sum(1 for n in node_outs if n.sensor_status == "online"),
        degraded_nodes=sum(1 for n in node_outs if n.sensor_status == "degraded"),
        offline_nodes=sum(1 for n in node_outs if n.sensor_status == "offline"),
        suspected_leak_nodes=sum(1 for n in node_outs if n.has_active_leak),
    )

    if offset > 0 or limit is not None:
        end = offset + limit if limit is not None else None
        paged_nodes = node_outs[offset:end]
        paged_ids = {n.id for n in paged_nodes}
        filtered_edges = [
            e
            for e in filtered_edges
            if e.from_node_id in paged_ids and e.to_node_id in paged_ids
        ]
        node_outs = paged_nodes

    return SensorsResponse(
        data_source=data_source,
        summary=summary,
        nodes=node_outs,
        connections=filtered_edges,
    )
