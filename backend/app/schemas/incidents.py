"""Leak incident summary, detail, and audit history schemas."""

from __future__ import annotations

from app.schemas.common import APIModel, UTCTimestamp
from app.schemas.priorities import PriorityOut
from app.schemas.recommendations import RepairRecommendationOut
from app.schemas.topology import PipelineNodeOut, WardSummary


class IncidentHistoryOut(APIModel):
    """Audit event in an incident lifecycle."""

    id: int
    incident_id: str
    event_type: str
    status: str
    severity: str
    notes: str
    observed_at: UTCTimestamp
    actor: str
    source: str


class IncidentOut(APIModel):
    """Incident list entry joined with ward name, duration, and Srujan priority."""

    id: str
    node_id: str
    edge_id: str | None = None
    ward_id: str
    ward_name: str
    title: str
    severity: str
    status: str
    leak_likelihood: float
    estimated_loss_lph: float
    human_impact_score: float
    affected_population: int
    started_at: UTCTimestamp
    updated_at: UTCTimestamp
    resolved_at: UTCTimestamp | None = None
    duration_minutes: int
    priority_score: float | None = None
    priority_rank: int | None = None
    data_source: str


class IncidentsListResponse(APIModel):
    """Response wrapper for GET /api/incidents."""

    data_source: str
    count: int
    critical_count: int
    total_estimated_loss_lph: float
    incidents: list[IncidentOut]


class IncidentDetailResponse(APIModel):
    """Full incident dossier returned by GET /api/incidents/{id}."""

    incident: IncidentOut
    node: PipelineNodeOut
    ward: WardSummary
    priority: PriorityOut | None = None
    recommendations: list[RepairRecommendationOut]
    history: list[IncidentHistoryOut]
