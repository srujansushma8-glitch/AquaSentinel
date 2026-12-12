"""Health and database/sync readiness endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.common import utc_now
from app.schemas.sync import DatabaseHealth, HealthResponse
from app.services.sync_service import get_or_init_sync_state

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def get_health(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    """Report API status, SQLite WAL journal state, active data adapter, and sync backlog."""
    db_status = "connected"
    journal_mode = "unknown"
    try:
        mode = db.execute(text("PRAGMA journal_mode;")).scalar()
        journal_mode = str(mode or "unknown").lower()
    except Exception:
        db_status = "error"

    sync_state = get_or_init_sync_state(db)
    if db.new:
        db.commit()

    overall_status = "ok" if db_status == "connected" else "degraded"
    return HealthResponse(
        status=overall_status,  # type: ignore[arg-type]
        service="aquasentinel-api",
        version=settings.app_version,
        database=DatabaseHealth(
            status=db_status,  # type: ignore[arg-type]
            journal_mode=journal_mode,
        ),
        data_source=settings.data_source,
        connectivity_mode=sync_state.connectivity_mode,  # type: ignore[arg-type]
        last_sync_at=sync_state.last_successful_sync_at,
        pending_events=sync_state.pending_events_count,
        timestamp=utc_now(),
    )
