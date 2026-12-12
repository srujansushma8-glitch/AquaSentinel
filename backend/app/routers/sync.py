"""Offline-first synchronization endpoint and sync diagnostics."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.db.models import SyncBatch, SyncOutbox
from app.schemas.common import format_utc_iso
from app.schemas.sync import SyncPushRequest, SyncResponse, SyncStatusSummary
from app.services.sync_service import get_or_init_sync_state, process_sync_batch

router = APIRouter(prefix="/api", tags=["Offline Synchronization"])


@router.post("/sync", response_model=SyncResponse)
def sync_events(
    payload: SyncPushRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> SyncResponse:
    """Ingest buffered events idempotently, enforce UTC order, and flush outbox on reconnect."""
    return process_sync_batch(db, payload, default_data_source=settings.data_source)


@router.get("/sync/status")
def get_sync_diagnostics(db: Session = Depends(get_db)) -> dict[str, Any]:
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
