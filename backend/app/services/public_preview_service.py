"""Public read-only Bengaluru GIS preview service backed by SQLite telemetry."""

from __future__ import annotations

import json
from collections import defaultdict
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import PipelineNode, SensorReading
from app.schemas.public import (
    PublicHumanImpactOut,
    PublicNetworkEdgeOut,
    PublicNetworkNodeOut,
    PublicNetworkPreviewResponse,
    PublicNetworkSummaryOut,
)
from app.services.bengaluru_gis import resolve_corridor_path, resolve_node_location
from app.services.incident_service import list_incidents
from app.services.priority_service import list_priorities
from app.services.topology_service import list_sensors, list_wards

SIMULATED_DISCLAIMER = (
    "DEMO / SIMULATED DATA — Simulated underground municipal pipeline corridors "
    "and synthetic telemetry for Bengaluru evaluation; not verified BWSSB pipeline "
    "locations or live field sensors."
)


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _classify_node_risk(
    sensor_status: str,
    latest_status: str | None,
    is_abnormal: bool,
    incident_severity: str | None,
    has_incident: bool,
) -> tuple[Literal["normal", "watch", "critical"], str]:
    if has_incident and (incident_severity == "critical" or latest_status == "critical"):
        return "critical", "Critical / Suspected Leak"
    if (
        has_incident
        or sensor_status in ("degraded", "offline")
        or is_abnormal
        or latest_status == "warning"
    ):
        return "watch", "Watch"
    return "normal", "Normal"


def get_public_network_preview(db: Session, data_source: str) -> PublicNetworkPreviewResponse:
    """Assemble simulated Bengaluru GIS nodes, street-aligned routes, and node telemetry."""
    wards_res = list_wards(db, data_source)
    sensors_res = list_sensors(db, data_source)
    incidents_res = list_incidents(db, data_source)
    priorities_res = list_priorities(db, data_source)

    ward_by_id = {w.id: w for w in wards_res.wards}
    priority_by_incident = {p.incident_id: p for p in priorities_res.priorities}

    # Pick the highest-priority open incident per node (list_incidents already sorts by priority_rank)
    incident_by_node = {}
    for inc in incidents_res.incidents:
        if inc.status == "resolved":
            continue
        if inc.node_id not in incident_by_node:
            incident_by_node[inc.node_id] = inc

    # Load historical readings per node to derive baseline vs latest pressure variance
    all_readings = db.scalars(
        select(SensorReading).order_by(
            SensorReading.observed_at.asc(),
            SensorReading.sequence_no.asc(),
            SensorReading.id.asc(),
        )
    ).all()
    readings_by_node: dict[str, list[SensorReading]] = defaultdict(list)
    for row in all_readings:
        readings_by_node[row.node_id].append(row)

    node_metadata_rows = db.execute(select(PipelineNode.id, PipelineNode.metadata_json)).all()
    metadata_by_node: dict[str, dict[str, object]] = {}
    for node_id, raw_meta in node_metadata_rows:
        try:
            metadata_by_node[node_id] = json.loads(raw_meta) if raw_meta else {}
        except ValueError:
            metadata_by_node[node_id] = {}

    node_by_id = {n.id: n for n in sensors_res.nodes}
    public_nodes: list[PublicNetworkNodeOut] = []

    for node in sensors_res.nodes:
        ward = ward_by_id.get(node.ward_id)
        incident = incident_by_node.get(node.id)
        priority = priority_by_incident.get(incident.id) if incident else None
        history = readings_by_node.get(node.id, [])
        latest = node.latest_reading

        latest_pressure = (
            latest.pressure_bar
            if latest is not None
            else (history[-1].pressure_bar if history else None)
        )
        latest_flow = (
            latest.flow_lps
            if latest is not None
            else (history[-1].flow_lps if history else None)
        )
        baseline_pressure = history[0].pressure_bar if history else latest_pressure

        if latest_pressure is not None and baseline_pressure is not None and baseline_pressure > 0:
            variance_bar = round(latest_pressure - baseline_pressure, 2)
            variance_pct = round(((latest_pressure - baseline_pressure) / baseline_pressure) * 100.0, 1)
        else:
            variance_bar = 0.0
            variance_pct = 0.0

        risk_status, risk_label = _classify_node_risk(
            sensor_status=node.sensor_status,
            latest_status=latest.status if latest else None,
            is_abnormal=bool(latest.is_abnormal) if latest else False,
            incident_severity=incident.severity if incident else None,
            has_incident=incident is not None,
        )

        # Leak probability: verbatim from incident likelihood when present, otherwise deterministic baseline
        if incident is not None:
            leak_probability = round(_clamp(incident.leak_likelihood, 0.0, 0.99), 2)
        elif node.sensor_status == "offline":
            leak_probability = 0.24
        elif risk_status == "watch":
            leak_probability = round(_clamp(0.28 + abs(variance_pct) * 0.012, 0.25, 0.68), 2)
        else:
            leak_probability = round(_clamp(0.03 + abs(variance_pct) * 0.01, 0.02, 0.14), 2)

        # Sensor confidence: prefer engine metadata if present, else deterministic from status & stability
        meta = metadata_by_node.get(node.id, {})
        raw_conf = meta.get("sensor_confidence") or meta.get("sensor_health")
        if isinstance(raw_conf, (int, float)):
            sensor_confidence = round(_clamp(float(raw_conf), 0.1, 0.99), 2)
        elif node.sensor_status == "offline":
            sensor_confidence = 0.42
        elif node.sensor_status == "degraded":
            sensor_confidence = 0.76
        elif risk_status == "critical":
            sensor_confidence = 0.94
        elif risk_status == "watch":
            sensor_confidence = 0.89
        else:
            sensor_confidence = 0.96

        vuln_index = ward.vulnerability_index if ward else 0.5
        ward_pop = ward.population if ward else 50000
        critical_facilities = ward.critical_facilities_count if ward else 0

        if priority is not None:
            priority_score = round(_clamp(priority.priority_score, 0.0, 100.0), 1)
            priority_rank = priority.priority_rank
        elif incident is not None:
            priority_score = round(_clamp(incident.priority_score or incident.human_impact_score, 0.0, 100.0), 1)
            priority_rank = incident.priority_rank
        elif node.sensor_status == "offline":
            priority_score = round(_clamp(38.0 + vuln_index * 18.0, 0.0, 100.0), 1)
            priority_rank = None
        elif risk_status == "watch":
            priority_score = round(_clamp(42.0 + vuln_index * 22.0 + abs(variance_pct) * 0.4, 0.0, 100.0), 1)
            priority_rank = None
        else:
            priority_score = round(_clamp(8.0 + vuln_index * 16.0 + min(4.0, abs(variance_pct) * 0.35), 0.0, 100.0), 1)
            priority_rank = None

        if incident is not None:
            impact_summary = (
                f"~{incident.affected_population:,} residents in exposure zone · "
                f"{critical_facilities} critical ward facilities · "
                f"{incident.estimated_loss_lph:,.0f} L/hr est. loss"
            )
        elif node.sensor_status == "offline":
            impact_summary = (
                f"Ward serves {ward_pop:,} residents · {critical_facilities} critical facilities · "
                "telemetry heartbeat watch"
            )
        else:
            impact_summary = (
                f"Ward serves {ward_pop:,} residents · {critical_facilities} critical facilities · "
                "nominal pressure envelope"
            )

        suspected_alert = incident.title if incident is not None else None
        anomaly_reason = (
            latest.anomaly_reason
            if latest and latest.anomaly_reason
            else (
                "Telemetry heartbeat timeout — awaiting field sensor sync"
                if node.sensor_status == "offline"
                else None
            )
        )

        public_nodes.append(
            PublicNetworkNodeOut(
                id=node.id,
                name=node.name,
                node_type=node.node_type,
                ward_id=node.ward_id,
                ward_code=ward.code if ward else node.ward_id.upper(),
                ward_name=node.ward_name,
                geographic_location=resolve_node_location(node.id, node.ward_name),
                lat=node.lat,
                lng=node.lng,
                elevation_m=node.elevation_m,
                sensor_status=node.sensor_status,
                pressure_bar=latest_pressure,
                flow_lps=latest_flow,
                pressure_variance_bar=variance_bar,
                pressure_variance_pct=variance_pct,
                leak_probability=leak_probability,
                sensor_confidence=sensor_confidence,
                last_updated_at=latest.observed_at if latest else node.last_seen_at,
                risk_status=risk_status,
                risk_label=risk_label,
                priority_score=priority_score,
                priority_rank=priority_rank,
                suspected_leak_alert=suspected_alert,
                anomaly_reason=anomaly_reason,
                estimated_loss_lph=incident.estimated_loss_lph if incident else None,
                human_impact=PublicHumanImpactOut(
                    affected_population=incident.affected_population if incident else None,
                    human_impact_score=incident.human_impact_score if incident else None,
                    ward_population=ward_pop,
                    critical_facilities_count=critical_facilities,
                    vulnerability_index=vuln_index,
                    summary=impact_summary,
                ),
            )
        )

    public_edges: list[PublicNetworkEdgeOut] = []
    for edge in sensors_res.connections:
        from_node = node_by_id.get(edge.from_node_id)
        to_node = node_by_id.get(edge.to_node_id)
        if not from_node or not to_node:
            continue
        public_edges.append(
            PublicNetworkEdgeOut(
                id=edge.id,
                from_node_id=edge.from_node_id,
                to_node_id=edge.to_node_id,
                diameter_mm=edge.diameter_mm,
                material=edge.material,
                length_m=edge.length_m,
                status=edge.status,
                corridor_path=resolve_corridor_path(
                    edge.id,
                    from_node.lat,
                    from_node.lng,
                    to_node.lat,
                    to_node.lng,
                ),
            )
        )

    if public_nodes:
        center_lat = round(sum(n.lat for n in public_nodes) / len(public_nodes), 5)
        center_lng = round(sum(n.lng for n in public_nodes) / len(public_nodes), 5)
    else:
        center_lat, center_lng = 12.9716, 77.5946

    # Default to highest-priority critical node (or first critical/watch/normal node)
    critical_nodes = [n for n in public_nodes if n.risk_status == "critical"]
    watch_nodes = [n for n in public_nodes if n.risk_status == "watch"]
    normal_nodes = [n for n in public_nodes if n.risk_status == "normal"]

    default_node = (
        sorted(critical_nodes, key=lambda n: (-n.priority_score, n.id))[0]
        if critical_nodes
        else (public_nodes[0] if public_nodes else None)
    )

    return PublicNetworkPreviewResponse(
        city="Bengaluru, Karnataka, India",
        data_source=data_source,
        disclaimer=SIMULATED_DISCLAIMER,
        center=[center_lat, center_lng],
        default_selected_node_id=default_node.id if default_node else None,
        summary=PublicNetworkSummaryOut(
            total_nodes=len(public_nodes),
            normal_nodes=len(normal_nodes),
            watch_nodes=len(watch_nodes),
            critical_nodes=len(critical_nodes),
            total_connections=len(public_edges),
        ),
        nodes=public_nodes,
        edges=public_edges,
    )
