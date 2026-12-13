"""Advisory repair-team recommendation query service."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.models import Incident, RepairRecommendation
from app.schemas.recommendations import RecommendationsResponse, RepairRecommendationOut

ADVISORY_NOTICE = (
    "Advisory recommendations only — AquaSentinel surfaces crew suitability, availability, "
    "and proximity without dispatching physical field teams."
)


def list_recommendations(
    db: Session,
    data_source: str,
    incident_id: str | None = None,
    ward_id: str | None = None,
    team_id: str | None = None,
) -> RecommendationsResponse:
    """Return recommended repair crew matches sorted by priority rank and suitability."""
    stmt = select(RepairRecommendation).options(
        joinedload(RepairRecommendation.incident).joinedload(Incident.ward),
        joinedload(RepairRecommendation.incident).joinedload(Incident.priority),
    )
    if incident_id:
        stmt = stmt.where(RepairRecommendation.incident_id == incident_id)
    if ward_id:
        stmt = stmt.join(RepairRecommendation.incident).where(Incident.ward_id == ward_id)
    if team_id:
        stmt = stmt.where(RepairRecommendation.team_id == team_id)

    rows = db.scalars(stmt).all()
    items = [
        RepairRecommendationOut(
            id=rec.id,
            incident_id=rec.incident_id,
            incident_title=rec.incident.title if rec.incident else rec.incident_id,
            ward_name=(
                rec.incident.ward.name
                if rec.incident and rec.incident.ward
                else (rec.incident.ward_id if rec.incident else "Unknown")
            ),
            priority_rank=(
                rec.incident.priority.priority_rank
                if rec.incident and rec.incident.priority
                else None
            ),
            team_id=rec.team_id,
            team_name=rec.team_name,
            specialty=rec.specialty,
            availability_status=rec.availability_status,
            skill_match_score=rec.skill_match_score,
            distance_km=rec.distance_km,
            estimated_eta_min=rec.estimated_eta_min,
            rationale=rec.rationale,
            advisory_only=True,
            created_at=rec.created_at,
            data_source=rec.data_source,
        )
        for rec in rows
    ]
    items.sort(
        key=lambda r: (
            r.priority_rank if r.priority_rank is not None else 9999,
            -r.skill_match_score,
            r.distance_km,
        )
    )

    return RecommendationsResponse(
        data_source=data_source,
        advisory_notice=ADVISORY_NOTICE,
        count=len(items),
        recommendations=items,
    )
