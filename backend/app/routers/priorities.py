"""Incident prioritization endpoints with RBAC enforcement."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import require_roles
from app.db.database import get_db
from app.db.models import User
from app.schemas.priorities import PrioritiesResponse
from app.services.priority_service import list_priorities

router = APIRouter(prefix="/api", tags=["Priorities"])


@router.get("/priorities", response_model=PrioritiesResponse)
def get_priorities(
    current_user: User = Depends(require_roles("system_admin", "city_engineer", "ward_engineer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PrioritiesResponse:
    """Return equity-based priority rankings scoped by role."""
    res = list_priorities(db, settings.data_source)
    if current_user.role == "ward_engineer" and current_user.assigned_ward_id:
        filtered = [p for p in res.priorities if p.ward_id == current_user.assigned_ward_id]
        res.priorities = filtered
        res.count = len(filtered)
    return res
