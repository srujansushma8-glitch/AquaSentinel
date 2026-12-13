"""Incident prioritization endpoints with RBAC enforcement."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import require_roles
from app.core.errors import AppError
from app.db.database import get_db
from app.db.models import User
from app.schemas.priorities import PrioritiesResponse
from app.services.priority_service import list_priorities

router = APIRouter(prefix="/api", tags=["Priorities"])


@router.get("/priorities", response_model=PrioritiesResponse)
def get_priorities(
    ward_id: str | None = Query(default=None, max_length=64),
    severity: Literal["critical", "high", "medium", "low"] | None = Query(default=None),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_roles("system_admin", "city_engineer", "ward_engineer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PrioritiesResponse:
    """Return equity-based priority rankings scoped by role."""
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
                message=f"Access denied to priorities outside assigned ward '{current_user.assigned_ward_id}'.",
            )
        scoped_ward = current_user.assigned_ward_id

    return list_priorities(
        db,
        settings.data_source,
        ward_id=scoped_ward,
        severity=severity,
        limit=limit,
        offset=offset,
    )
