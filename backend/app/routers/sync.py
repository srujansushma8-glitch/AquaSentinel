"""Offline-first synchronization endpoint and sync diagnostics with RBAC."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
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

_SYNC_PRIVILEGED_ROLES = frozenset({"system_admin", "city_engineer"})
_SYNC_SCOPED_ROLES = frozenset({"ward_engineer", "field_crew"})


def _authorize_sync_request(
    db: Session,
    payload: SyncPushRequest,
    current_user: User,
) -> None:
    """Enforce RBAC on sync connectivity transitions, event types, and incident scope."""
    if current_user.role in _SYNC_PRIVILEGED_ROLES:
        return

    if current_user.role not in _SYNC_SCOPED_ROLES:
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Insufficient permissions to execute synchronization.",
        )

    if payload.connectivity_action != "sync":
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Only system administrators and city engineers may change connectivity mode.",
        )

    for evt in payload.events:
        if evt.event_type != "incident_acknowledge":
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message=f"Only system administrators and city engineers may submit '{evt.event_type}' events.",
            )

        inc_id = str(evt.payload.get("incident_id", "")).strip()
        inc = db.get(Incident, inc_id) if inc_id else None

        if current_user.role == "ward_engineer":
            if not current_user.assigned_ward_id:
                raise AppError(
                    status_code=403,
                    code="FORBIDDEN",
                    message="Account has no assigned ward scope.",
                )
            if inc is not None and inc.ward_id != current_user.assigned_ward_id:
                raise AppError(
                    status_code=403,
                    code="FORBIDDEN",
                    message="Cannot acknowledge incidents outside your assigned ward.",
                )
            continue

        if not current_user.assigned_team_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Account has no assigned repair team scope.",
            )
        if inc is not None:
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


@router.post("/sync", response_model=SyncResponse)
def sync_events(
    payload: SyncPushRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> SyncResponse:
    """Ingest buffered events idempotently with RBAC validation on mutated incidents."""
    _authorize_sync_request(db, payload, current_user)
    return process_sync_batch(db, payload, default_data_source=settings.data_source)


@router.get("/sync/status")
def get_sync_diagnostics(
    batches_limit: int = Query(default=10, ge=1, le=100),
    batches_offset: int = Query(default=0, ge=0),
    outbox_limit: int = Query(default=25, ge=1, le=200),
    outbox_offset: int = Query(default=0, ge=0),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return sync state, recent batches, and pending outbox items for System Status UI."""
    state = get_or_init_sync_state(db)
    if db.new or db.dirty:
        try:
            db.commit()
        except SQLAlchemyError:
            db.rollback()
            raise

    recent_batches = db.scalars(
        select(SyncBatch).order_by(SyncBatch.id.desc()).offset(batches_offset).limit(batches_limit)
    ).all()
    pending_items = db.scalars(
        select(SyncOutbox)
        .where(SyncOutbox.status != "synced")
        .order_by(SyncOutbox.id.desc())
        .offset(outbox_offset)
        .limit(outbox_limit)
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
