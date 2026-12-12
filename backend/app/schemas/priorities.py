"""Equity-based prioritization schemas (consumed verbatim from Srujan)."""

from __future__ import annotations

from app.schemas.common import APIModel, UTCTimestamp


class EquityBreakdown(APIModel):
    """Sub-factor contributions supplied by Srujan's equity scoring model."""

    vulnerable_population_score: float
    critical_facilities_score: float
    water_scarcity_exposure: float
    hydraulic_loss_severity: float


class ComparisonMethod(APIModel):
    """Comparison row showing how different prioritization strategies rank an incident."""

    method: str
    label: str
    score: float
    rank: int


class PriorityOut(APIModel):
    """Prioritization record for a single incident."""

    incident_id: str
    incident_title: str
    ward_id: str
    ward_name: str
    severity: str
    priority_score: float
    priority_rank: int
    scoring_model: str
    equity_breakdown: EquityBreakdown
    rationale: str
    comparison_methods: list[ComparisonMethod]
    computed_at: UTCTimestamp
    data_source: str


class PrioritiesResponse(APIModel):
    """Response wrapper for GET /api/priorities."""

    data_source: str
    scoring_model: str
    count: int
    priorities: list[PriorityOut]
