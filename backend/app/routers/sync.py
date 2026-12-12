"""Offline-first synchronization endpoint and sync diagnostics with RBAC."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import get_current_user
from app.core.errors import AppError
from app.db.database import get_db
from app.db.models import Incident, RepairRecommendation, SyncBatch, SyncOutbox, User
from app.schemas.common import format_utc_iso
from app.schemas.sync import SyncPushRequest, SyncResponse, SyncStatusSummary
from app.services.sync_service import get_or_init_sync_state, process_sync_batch

router = APIRouter(prefix="/api", tags=["Offline Synchronization"])


@router.post("/sync", response_model=SyncResponse)
def sync_events(
    payload: SyncPushRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> SyncResponse:
    """Ingest buffered events idempotently with RBAC validation on mutated incidents."""
    if current_user.role in ("ward_engineer", "field_crew"):
        for evt in payload.events:
            if evt.event_type == "incident_acknowledge":
                inc_id = str(evt.payload.get("incident_id", ""))
                inc = db.get(Incident, inc_id)
                if inc is not None:
                    if current_user.role == "ward_engineer" and inc.ward_id != current_user.assigned_ward_id:
                        raise AppError(
                            status_code=403,
                            code="FORBIDDEN",
                            message="Cannot acknowledge incidents outside your assigned ward.",
                        )
                    if current_user.role == "field_crew":
                        assigned = db.scalar(
                            select(RepairRecommendation).where(
                                RepairRecommendation.incident_id == inc.id,
                                RepairRecommendation.team_id == current_user.assigned_team_id,
                            )
                        )
                        if assigned is None:
                            raise AppError(
                                status_code=403,
                                code="FORBIDDEN",
                                message="Crew can only update incidents assigned to their team.",
                            )

    return process_sync_batch(db, payload, default_data_source=settings.data_source)


@router.get("/sync/status")
def get_sync_diagnostics(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return sync state, recent batches, and pending outbox items for System Status UI."""
    state = get_or_init_sync_state(db)
    db.commit()

    recent_batches = db.scalars(
        select(SyncBatch).order_by(SyncBatch.id.desc()).limit(10)
    ).all()
    pending_items = db.scalars(
        select(SyncOutbox).where(SyncOutbox.status != "synced").order_by(SyncOutbox.id.desc()).limit(25)
    ).all()

    return {
        "sync_status": SyncStatusSummary(
            connectivity_mode=state.connectivity_mode,  # type: ignore[arg-type]
            last_successful_sync_at=state.last_successful_sync_at,
            pending_events_count=state.pending_events_count,
            last_sync_error=state.last_sync_error,
        ).model_dump(mode="json"),
        "pending_outbox": [
            {
                "event_id": item.event_id,
                "event_type": item.event_type,
                "status": item.status,
                "attempts": item.attempts,
                "last_error": item.last_error,
                "created_at": format_utc_iso(item.created_at),
            }
            for item in pending_items
        ],
        "recent_batches": [
            {
                "batch_id": b.batch_id,
                "client_id": b.client_id,
                "status": b.status,
                "accepted_count": b.accepted_count,
                "deduplicated_count": b.deduplicated_count,
                "rejected_count": b.rejected_count,
                "completed_at": format_utc_iso(b.completed_at),
            }
            for b in recent_batches
        ],
    }
