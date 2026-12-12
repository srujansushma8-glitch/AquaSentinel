"""Municipal wards and geographic boundaries endpoint with RBAC scoping."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import get_current_user
from app.db.database import get_db
from app.db.models import User
from app.schemas.topology import WardsResponse
from app.services.topology_service import list_wards

router = APIRouter(prefix="/api", tags=["Wards"])


@router.get("/wards", response_model=WardsResponse)
def get_wards(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> WardsResponse:
    """Return ward profiles scoped by RBAC role."""
    res = list_wards(db, settings.data_source)
    if current_user.role in ("ward_engineer", "field_crew") and current_user.assigned_ward_id:
        res.wards = [w for w in res.wards if w.id == current_user.assigned_ward_id]
    return res
