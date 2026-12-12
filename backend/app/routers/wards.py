"""Municipal wards and geographic boundaries endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.topology import WardsResponse
from app.services.topology_service import list_wards

router = APIRouter(prefix="/api", tags=["Wards"])


@router.get("/wards", response_model=WardsResponse)
def get_wards(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> WardsResponse:
    """Return ward profiles, vulnerability index, GeoJSON boundaries, and node/incident counts."""
    return list_wards(db, settings.data_source)
