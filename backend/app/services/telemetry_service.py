"""Sensor telemetry query service ordered chronologically by observed_at."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import PipelineNode, SensorReading
from app.schemas.readings import ReadingsResponse, SensorReadingOut


def list_readings(
    db: Session,
    data_source: str,
    node_id: str | None = None,
    ward_id: str | None = None,
    abnormal_only: bool = False,
    since: datetime | None = None,
    until: datetime | None = None,
    limit: int = 100,
    offset: int = 0,
) -> ReadingsResponse:
    """Return flow and pressure telemetry ordered newest-first by observed_at and sequence_no."""
    stmt = (
        select(SensorReading, PipelineNode.name, PipelineNode.ward_id)
        .join(PipelineNode, SensorReading.node_id == PipelineNode.id)
        .order_by(
            SensorReading.observed_at.desc(),
            SensorReading.sequence_no.desc(),
            SensorReading.id.desc(),
        )
    )
    if node_id:
        stmt = stmt.where(SensorReading.node_id == node_id)
    if ward_id:
        stmt = stmt.where(PipelineNode.ward_id == ward_id)
    if abnormal_only:
        stmt = stmt.where(SensorReading.is_abnormal.is_(True))
    if since:
        stmt = stmt.where(SensorReading.observed_at >= since)
    if until:
        stmt = stmt.where(SensorReading.observed_at <= until)

    rows = db.execute(stmt.offset(offset).limit(limit)).all()
    items = [
        SensorReadingOut(
            id=reading.id,
            event_id=reading.event_id,
            node_id=reading.node_id,
            node_name=node_name,
            ward_id=w_id,
            flow_lps=reading.flow_lps,
            pressure_bar=reading.pressure_bar,
            status=reading.status,
            is_abnormal=reading.is_abnormal,
            anomaly_reason=reading.anomaly_reason,
            observed_at=reading.observed_at,
            sequence_no=reading.sequence_no,
            ingested_at=reading.ingested_at,
            data_source=reading.data_source,
        )
        for reading, node_name, w_id in rows
    ]

    return ReadingsResponse(
        data_source=data_source,
        count=len(items),
        abnormal_count=sum(1 for item in items if item.is_abnormal),
        readings=items,
    )
