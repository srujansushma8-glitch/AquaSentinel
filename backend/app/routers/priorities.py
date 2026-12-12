"""Incident prioritization endpoints consuming Srujan's scoring outputs."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.priorities import PrioritiesResponse
from app.services.priority_service import list_priorities

router = APIRouter(prefix="/api", tags=["Priorities"])


@router.get("/priorities", response_model=PrioritiesResponse)
def get_priorities(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PrioritiesResponse:
    """Return equity-based priority rankings, breakdowns, and strategy comparisons."""
    return list_priorities(db, settings.data_source)
