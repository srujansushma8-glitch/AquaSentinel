"""Public read-only landing preview schemas for the Bengaluru GIS map."""

from __future__ import annotations

from typing import Literal

from app.schemas.common import APIModel, UTCTimestamp


class PublicHumanImpactOut(APIModel):
    """Human-impact and ward exposure details for a monitored node."""

    affected_population: int | None = None
    human_impact_score: float | None = None
    ward_population: int
    critical_facilities_count: int
    vulnerability_index: float
    summary: str


class PublicNetworkNodeOut(APIModel):
    """Simulated monitoring node payload for the landing page GIS explorer."""

    id: str
    name: str
    node_type: Literal["junction", "reservoir", "pump", "valve", "sensor"]
    ward_id: str
    ward_code: str
    ward_name: str
    geographic_location: str
    lat: float
    lng: float
    elevation_m: float
    sensor_status: Literal["online", "degraded", "offline"]
    pressure_bar: float | None = None
    flow_lps: float | None = None
    pressure_variance_bar: float
    pressure_variance_pct: float
    leak_probability: float
    sensor_confidence: float
    last_updated_at: UTCTimestamp | None = None
    risk_status: Literal["normal", "watch", "critical"]
    risk_label: str
    priority_score: float
    priority_rank: int | None = None
    suspected_leak_alert: str | None = None
    anomaly_reason: str | None = None
    estimated_loss_lph: float | None = None
    human_impact: PublicHumanImpactOut


class PublicNetworkEdgeOut(APIModel):
    """Simulated underground pipeline corridor with street-aligned coordinates."""

    id: str
    from_node_id: str
    to_node_id: str
    diameter_mm: int
    material: str
    length_m: float
    status: Literal["normal", "suspected_leak", "isolated"]
    corridor_path: list[list[float]]


class PublicNetworkSummaryOut(APIModel):
    """Roll-up status counts across simulated Bengaluru monitoring nodes."""

    total_nodes: int
    normal_nodes: int
    watch_nodes: int
    critical_nodes: int
    total_connections: int


class PublicNetworkPreviewResponse(APIModel):
    """Response wrapper for GET /api/public/network-preview."""

    city: str
    data_source: str
    disclaimer: str
    center: list[float]
    default_selected_node_id: str | None = None
    summary: PublicNetworkSummaryOut
    nodes: list[PublicNetworkNodeOut]
    edges: list[PublicNetworkEdgeOut]
