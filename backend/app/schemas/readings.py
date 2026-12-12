"""Sensor telemetry reading schemas."""

from __future__ import annotations

from app.schemas.common import APIModel, UTCTimestamp


class SensorReadingOut(APIModel):
    """Single chronological sensor telemetry reading."""

    id: int
    event_id: str
    node_id: str
    node_name: str
    ward_id: str
    flow_lps: float
    pressure_bar: float
    status: str
    is_abnormal: bool
    anomaly_reason: str | None = None
    observed_at: UTCTimestamp
    sequence_no: int
    ingested_at: UTCTimestamp
    data_source: str


class ReadingsResponse(APIModel):
    """Response wrapper for GET /api/readings."""

    data_source: str
    count: int
    abnormal_count: int
    readings: list[SensorReadingOut]
