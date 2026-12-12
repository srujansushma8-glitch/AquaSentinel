"""Advisory repair-team recommendation endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.recommendations import RecommendationsResponse
from app.services.recommendation_service import list_recommendations

router = APIRouter(prefix="/api", tags=["Recommendations"])


@router.get("/recommendations", response_model=RecommendationsResponse)
def get_recommendations(
    incident_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> RecommendationsResponse:
    """Return advisory-only repair crew recommendations sorted by priority and match."""
    return list_recommendations(db, settings.data_source, incident_id=incident_id)
