"""Advisory repair-team recommendation schemas."""

from __future__ import annotations

from app.schemas.common import APIModel, UTCTimestamp


class RepairRecommendationOut(APIModel):
    """Advisory repair crew recommendation (never real dispatch)."""

    id: str
    incident_id: str
    incident_title: str
    ward_name: str
    priority_rank: int | None = None
    team_id: str
    team_name: str
    specialty: str
    availability_status: str
    skill_match_score: float
    distance_km: float
    estimated_eta_min: int
    rationale: str
    advisory_only: bool = True
    created_at: UTCTimestamp
    data_source: str


class RecommendationsResponse(APIModel):
    """Response wrapper for GET /api/recommendations."""

    data_source: str
    advisory_notice: str
    count: int
    recommendations: list[RepairRecommendationOut]
