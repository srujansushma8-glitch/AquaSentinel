"""Network analytics, benchmarks, and water-loss metrics endpoint with RBAC."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import require_roles
from app.db.database import get_db
from app.db.models import User
from app.schemas.analytics import AnalyticsResponse
from app.services.analytics_service import compute_analytics

router = APIRouter(prefix="/api", tags=["Analytics"])


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(
    window: str = Query(default="24h", description="Aggregation window: 6h, 24h, or 7d"),
    current_user: User = Depends(require_roles("system_admin", "city_engineer", "ward_engineer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AnalyticsResponse:
    """Return aggregated telemetry time-series, benchmarks, and water-loss KPIs scoped by role."""
    res = compute_analytics(db, settings.data_source, window=window)
    if current_user.role == "ward_engineer" and current_user.assigned_ward_id:
        res.ward_breakdowns = [
            wb for wb in res.ward_breakdowns if wb.ward_id == current_user.assigned_ward_id
        ]
    return res
