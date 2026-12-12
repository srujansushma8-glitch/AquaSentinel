"""Advisory repair-team recommendation endpoints with RBAC scoping."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import get_current_user
from app.core.errors import AppError
from app.db.database import get_db
from app.db.models import Incident, User
from app.schemas.recommendations import RecommendationsResponse
from app.services.recommendation_service import list_recommendations

router = APIRouter(prefix="/api", tags=["Recommendations"])


@router.get("/recommendations", response_model=RecommendationsResponse)
def get_recommendations(
    incident_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> RecommendationsResponse:
    """Return advisory repair crew recommendations scoped by role."""
    res = list_recommendations(db, settings.data_source, incident_id=incident_id)

    if current_user.role == "ward_engineer" and current_user.assigned_ward_id:
        inc_wards = {
            row.id: row.ward_id
            for row in db.query(Incident.id, Incident.ward_id).all()
        }
        if incident_id and inc_wards.get(incident_id) != current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Cannot view repair advisories outside your assigned ward.",
            )
        filtered = [
            rec
            for rec in res.recommendations
            if inc_wards.get(rec.incident_id) == current_user.assigned_ward_id
        ]
        res.recommendations = filtered
        res.count = len(filtered)

    elif current_user.role == "field_crew":
        if not current_user.assigned_team_id:
            res.recommendations = []
            res.count = 0
            return res
        filtered = [
            rec for rec in res.recommendations if rec.team_id == current_user.assigned_team_id
        ]
        if incident_id and not filtered:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Incident is not assigned to your field repair crew.",
            )
        res.recommendations = filtered
        res.count = len(filtered)

    return res
