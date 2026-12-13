"""Priority listing service exposing Srujan's documented scores verbatim."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.models import Incident, IncidentPriority
from app.schemas.priorities import PrioritiesResponse
from app.services.incident_service import _to_priority_out


def list_priorities(
    db: Session,
    data_source: str,
    ward_id: str | None = None,
    severity: str | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> PrioritiesResponse:
    """Return Srujan's ranked priority scores, equity breakdowns, and method comparisons."""
    stmt = (
        select(IncidentPriority)
        .options(joinedload(IncidentPriority.incident).joinedload(Incident.ward))
        .order_by(IncidentPriority.priority_rank.asc(), IncidentPriority.priority_score.desc())
    )
    if ward_id or severity:
        stmt = stmt.join(IncidentPriority.incident)
        if ward_id:
            stmt = stmt.where(Incident.ward_id == ward_id)
        if severity:
            stmt = stmt.where(Incident.severity == severity)

    rows = db.scalars(stmt).all()

    items = [
        _to_priority_out(
            p,
            p.incident,
            p.incident.ward.name if p.incident.ward else p.incident.ward_id,
        )
        for p in rows
        if p.incident is not None
    ]

    scoring_model = items[0].scoring_model if items else "srujan-equity-v1"
    if offset > 0 or limit is not None:
        end = offset + limit if limit is not None else None
        items = items[offset:end]

    return PrioritiesResponse(
        data_source=data_source,
        scoring_model=scoring_model,
        count=len(items),
        priorities=items,
    )
