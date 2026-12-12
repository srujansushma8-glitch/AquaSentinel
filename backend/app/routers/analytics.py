"""Network analytics, benchmarks, and water-loss metrics endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.analytics import AnalyticsResponse
from app.services.analytics_service import compute_analytics

router = APIRouter(prefix="/api", tags=["Analytics"])


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(
    window: str = Query(default="24h", description="Aggregation window: 6h, 24h, or 7d"),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AnalyticsResponse:
    """Return aggregated telemetry time-series, incident trends, benchmarks, and water-loss KPIs."""
    return compute_analytics(db, settings.data_source, window=window)
