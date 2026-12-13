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
    incident_id: str | None = Query(default=None, max_length=64),
    ward_id: str | None = Query(default=None, max_length=64),
    team_id: str | None = Query(default=None, max_length=64),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> RecommendationsResponse:
    """Return advisory repair crew recommendations scoped by role."""
    scoped_ward = ward_id
    if current_user.role == "ward_engineer":
        if not current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Account has no assigned ward scope.",
            )
        if ward_id and ward_id != current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Cannot view repair advisories outside your assigned ward.",
            )
        scoped_ward = current_user.assigned_ward_id

    if current_user.role == "ward_engineer" and incident_id:
        inc = db.get(Incident, incident_id)
        if inc is None or inc.ward_id != current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Cannot view repair advisories outside your assigned ward.",
            )

    scoped_team = team_id
    if current_user.role == "field_crew":
        if not current_user.assigned_team_id:
            return list_recommendations(
                db, settings.data_source, incident_id="__none__"
            )
        if team_id and team_id != current_user.assigned_team_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Cannot view repair advisories for another repair crew.",
            )
        scoped_team = current_user.assigned_team_id

    res = list_recommendations(
        db,
        settings.data_source,
        incident_id=incident_id,
        ward_id=scoped_ward,
        team_id=scoped_team,
    )

    if current_user.role == "field_crew" and incident_id and not res.recommendations:
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Incident is not assigned to your field repair crew.",
        )

    if offset > 0 or limit is not None:
        end = offset + limit if limit is not None else None
        res.recommendations = res.recommendations[offset:end]
        res.count = len(res.recommendations)

    return res
