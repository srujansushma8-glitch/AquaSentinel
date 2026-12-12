"""Ward, pipeline node, and pipe connection schemas."""

from __future__ import annotations

from typing import Any, Literal

from app.schemas.common import APIModel, UTCTimestamp


class LatLng(APIModel):
    """WGS84 geographic coordinate pair."""

    lat: float
    lng: float


class WardSummary(APIModel):
    """Municipal ward overview, demographics, and map boundary GeoJSON."""

    id: str
    code: str
    name: str
    population: int
    vulnerability_index: float
    critical_facilities_count: int
    centroid: LatLng
    boundary_geojson: dict[str, Any]
    monitored_nodes_count: int
    active_incidents_count: int


class WardsResponse(APIModel):
    """Response wrapper for GET /api/wards."""

    data_source: str
    wards: list[WardSummary]


class LatestReadingSnapshot(APIModel):
    """Compact latest reading attached to a pipeline sensor node."""

    event_id: str
    flow_lps: float
    pressure_bar: float
    status: str
    is_abnormal: bool
    anomaly_reason: str | None = None
    observed_at: UTCTimestamp


class PipelineNodeOut(APIModel):
    """Pipeline node with sensor status and latest reading snapshot."""

    id: str
    name: str
    node_type: Literal["junction", "reservoir", "pump", "valve", "sensor"]
    ward_id: str
    ward_name: str
    lat: float
    lng: float
    elevation_m: float
    sensor_status: Literal["online", "degraded", "offline"]
    has_active_leak: bool
    last_seen_at: UTCTimestamp | None = None
    latest_reading: LatestReadingSnapshot | None = None


class PipeConnectionOut(APIModel):
    """Pipe segment linking two pipeline nodes."""

    id: str
    from_node_id: str
    to_node_id: str
    diameter_mm: int
    material: str
    length_m: float
    status: Literal["normal", "suspected_leak", "isolated"]


class SensorsSummary(APIModel):
    """Node health roll-up counters for Overview and System panels."""

    total_nodes: int
    online_nodes: int
    degraded_nodes: int
    offline_nodes: int
    suspected_leak_nodes: int


class SensorsResponse(APIModel):
    """Response wrapper for GET /api/sensors."""

    data_source: str
    summary: SensorsSummary
    nodes: list[PipelineNodeOut]
    connections: list[PipeConnectionOut]
