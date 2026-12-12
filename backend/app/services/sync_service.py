"""Offline-first synchronization engine: idempotent dedup, UTC ordering, and outbox flush."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.models import (
    Incident,
    IncidentHistory,
    IncidentPriority,
    PipelineNode,
    RepairRecommendation,
    SensorReading,
    SyncBatch,
    SyncInboxDedup,
    SyncOutbox,
    SyncState,
    Ward,
)
from app.schemas.common import utc_now, validate_utc_timestamp
from app.schemas.sync import (
    SyncDelta,
    SyncEventIn,
    SyncItemError,
    SyncPushRequest,
    SyncResponse,
    SyncStatusSummary,
)


def _canonical_hash(payload: dict[str, Any]) -> str:
    serialized = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def get_or_init_sync_state(db: Session) -> SyncState:
    """Return singleton SyncState row, initializing if absent."""
    state = db.get(SyncState, "global")
    if state is None:
        now = utc_now()
        state = SyncState(
            key="global",
            connectivity_mode="online",
            last_successful_sync_at=now,
            last_sync_error=None,
            pending_events_count=0,
            updated_at=now,
        )
        db.add(state)
        db.flush()
    return state


def _apply_sensor_reading(
    db: Session,
    event: SyncEventIn,
    now: datetime,
    data_source: str,
) -> None:
    p = event.payload
    node_id = str(p.get("node_id", "")).strip()
    if not node_id:
        raise ValueError("sensor_reading payload requires 'node_id'.")
    node = db.get(PipelineNode, node_id)
    if node is None:
        raise ValueError(f"Unknown pipeline node '{node_id}'.")

    flow_lps = float(p["flow_lps"])
    pressure_bar = float(p["pressure_bar"])
    if flow_lps < 0 or pressure_bar < 0:
        raise ValueError("flow_lps and pressure_bar must be non-negative.")

    status = str(p.get("status", "normal"))
    is_abnormal = bool(p.get("is_abnormal", status in {"warning", "critical"}))
    anomaly_reason = p.get("anomaly_reason")

    db.add(
        SensorReading(
            event_id=event.event_id,
            node_id=node_id,
            flow_lps=flow_lps,
            pressure_bar=pressure_bar,
            status=status,
            is_abnormal=is_abnormal,
            anomaly_reason=str(anomaly_reason) if anomaly_reason else None,
            observed_at=event.observed_at,
            sequence_no=event.sequence_no,
            ingested_at=now,
            data_source=str(p.get("data_source", data_source)),
        )
    )
    if node.last_seen_at is None or event.observed_at >= node.last_seen_at:
        node.last_seen_at = event.observed_at
        if status in {"online", "degraded", "offline"}:
            node.sensor_status = status
        elif node.sensor_status == "offline":
            node.sensor_status = "online"


def _apply_incident_upsert(
    db: Session,
    event: SyncEventIn,
    now: datetime,
    data_source: str,
) -> None:
    p = event.payload
    inc_id = str(p.get("id") or p.get("incident_id") or "").strip()
    if not inc_id:
        raise ValueError("incident_upsert payload requires 'id' or 'incident_id'.")
    node_id = str(p.get("node_id", "")).strip()
    ward_id = str(p.get("ward_id", "")).strip()
    if db.get(PipelineNode, node_id) is None:
        raise ValueError(f"Unknown node_id '{node_id}'.")
    if db.get(Ward, ward_id) is None:
        raise ValueError(f"Unknown ward_id '{ward_id}'.")

    started_at = (
        validate_utc_timestamp(p["started_at"]) if p.get("started_at") else event.observed_at
    )
    resolved_at = (
        validate_utc_timestamp(p["resolved_at"]) if p.get("resolved_at") else None
    )
    src = str(p.get("data_source", data_source))

    existing = db.get(Incident, inc_id)
    if existing is None:
        existing = Incident(
            id=inc_id,
            external_id=p.get("external_id"),
            node_id=node_id,
            edge_id=p.get("edge_id"),
            ward_id=ward_id,
            title=str(p["title"]),
            severity=str(p["severity"]),
            status=str(p.get("status", "active")),
            leak_likelihood=float(p["leak_likelihood"]),
            estimated_loss_lph=float(p["estimated_loss_lph"]),
            human_impact_score=float(p["human_impact_score"]),
            affected_population=int(p.get("affected_population", 0)),
            started_at=started_at,
            updated_at=event.observed_at,
            resolved_at=resolved_at,
            data_source=src,
        )
        db.add(existing)
    else:
        if event.observed_at >= existing.updated_at:
            existing.title = str(p.get("title", existing.title))
            existing.severity = str(p.get("severity", existing.severity))
            existing.status = str(p.get("status", existing.status))
            existing.leak_likelihood = float(p.get("leak_likelihood", existing.leak_likelihood))
            existing.estimated_loss_lph = float(
                p.get("estimated_loss_lph", existing.estimated_loss_lph)
            )
            existing.human_impact_score = float(
                p.get("human_impact_score", existing.human_impact_score)
            )
            existing.affected_population = int(
                p.get("affected_population", existing.affected_population)
            )
            existing.updated_at = event.observed_at
            existing.resolved_at = resolved_at
            existing.data_source = src

    db.add(
        IncidentHistory(
            incident_id=inc_id,
            event_type=str(p.get("history_event_type", "synced_update")),
            status=existing.status,
            severity=existing.severity,
            notes=str(p.get("notes", "Synchronized from external intelligence stream.")),
            observed_at=event.observed_at,
            actor=str(p.get("actor", "sync_engine")),
            source=src,
        )
    )


def _apply_priority_update(
    db: Session,
    event: SyncEventIn,
    now: datetime,
    data_source: str,
) -> None:
    p = event.payload
    inc_id = str(p.get("incident_id", "")).strip()
    if not inc_id or db.get(Incident, inc_id) is None:
        raise ValueError(f"Unknown incident_id '{inc_id}' for priority_update.")

    computed_at = (
        validate_utc_timestamp(p["computed_at"]) if p.get("computed_at") else event.observed_at
    )
    src = str(p.get("data_source", data_source))
    existing = db.scalar(select(IncidentPriority).where(IncidentPriority.incident_id == inc_id))

    breakdown_json = json.dumps(p["equity_breakdown"])
    comparison_json = json.dumps(p.get("comparison_methods", []))

    if existing is None:
        db.add(
            IncidentPriority(
                incident_id=inc_id,
                priority_score=float(p["priority_score"]),
                priority_rank=int(p["priority_rank"]),
                scoring_model=str(p.get("scoring_model", "srujan-equity-v1")),
                equity_breakdown_json=breakdown_json,
                rationale=str(p["rationale"]),
                comparison_methods_json=comparison_json,
                computed_at=computed_at,
                data_source=src,
            )
        )
    elif computed_at >= existing.computed_at:
        existing.priority_score = float(p["priority_score"])
        existing.priority_rank = int(p["priority_rank"])
        existing.scoring_model = str(p.get("scoring_model", existing.scoring_model))
        existing.equity_breakdown_json = breakdown_json
        existing.rationale = str(p["rationale"])
        existing.comparison_methods_json = comparison_json
        existing.computed_at = computed_at
        existing.data_source = src


def _apply_recommendation_upsert(
    db: Session,
    event: SyncEventIn,
    now: datetime,
    data_source: str,
) -> None:
    p = event.payload
    rec_id = str(p.get("id", "")).strip()
    inc_id = str(p.get("incident_id", "")).strip()
    if not rec_id or not inc_id or db.get(Incident, inc_id) is None:
        raise ValueError("recommendation_upsert requires valid 'id' and existing 'incident_id'.")

    src = str(p.get("data_source", data_source))
    existing = db.get(RepairRecommendation, rec_id)
    if existing is None:
        db.add(
            RepairRecommendation(
                id=rec_id,
                incident_id=inc_id,
                team_id=str(p["team_id"]),
                team_name=str(p["team_name"]),
                specialty=str(p["specialty"]),
                availability_status=str(p["availability_status"]),
                skill_match_score=float(p["skill_match_score"]),
                distance_km=float(p["distance_km"]),
                estimated_eta_min=int(p["estimated_eta_min"]),
                rationale=str(p["rationale"]),
                advisory_only=True,
                created_at=event.observed_at,
                data_source=src,
            )
        )
    else:
        existing.availability_status = str(p.get("availability_status", existing.availability_status))
        existing.skill_match_score = float(p.get("skill_match_score", existing.skill_match_score))
        existing.distance_km = float(p.get("distance_km", existing.distance_km))
        existing.estimated_eta_min = int(p.get("estimated_eta_min", existing.estimated_eta_min))
        existing.rationale = str(p.get("rationale", existing.rationale))
        existing.advisory_only = True
        existing.data_source = src


def _apply_incident_acknowledge(
    db: Session,
    event: SyncEventIn,
    now: datetime,
    data_source: str,
) -> None:
    p = event.payload
    inc_id = str(p.get("incident_id", "")).strip()
    inc = db.get(Incident, inc_id)
    if inc is None:
        raise ValueError(f"Unknown incident_id '{inc_id}'.")

    new_status = str(p.get("status", "acknowledged"))
    if new_status not in {"active", "investigating", "acknowledged", "resolved"}:
        raise ValueError(f"Invalid incident status '{new_status}'.")

    if event.observed_at >= inc.updated_at or inc.status != new_status:
        inc.status = new_status
        inc.updated_at = max(inc.updated_at, event.observed_at)
        if new_status == "resolved":
            inc.resolved_at = event.observed_at

    db.add(
        IncidentHistory(
            incident_id=inc_id,
            event_type="operator_acknowledge",
            status=new_status,
            severity=inc.severity,
            notes=str(p.get("notes", "Acknowledged from dashboard offline-capable console.")),
            observed_at=event.observed_at,
            actor=str(p.get("actor", "operator_console")),
            source=str(p.get("source", data_source)),
        )
    )


EVENT_HANDLERS = {
    "sensor_reading": _apply_sensor_reading,
    "incident_upsert": _apply_incident_upsert,
    "priority_update": _apply_priority_update,
    "recommendation_upsert": _apply_recommendation_upsert,
    "incident_acknowledge": _apply_incident_acknowledge,
}


def process_sync_batch(
    db: Session,
    request: SyncPushRequest,
    default_data_source: str,
) -> SyncResponse:
    """Execute idempotent timestamp-ordered batch ingestion, buffering, and outbox flush."""
    now = utc_now()
    batch_id = f"batch_{uuid.uuid4().hex[:12]}"
    state = get_or_init_sync_state(db)

    if request.connectivity_action == "go_offline":
        state.connectivity_mode = "simulated_offline"
        state.updated_at = now
    elif request.connectivity_action == "go_online":
        state.connectivity_mode = "online"
        state.updated_at = now

    ordered_events = sorted(request.events, key=lambda e: (e.observed_at, e.sequence_no))

    accepted_count = 0
    deduplicated_count = 0
    rejected_count = 0
    errors: list[SyncItemError] = []

    for event in ordered_events:
        payload_hash = _canonical_hash(event.payload)
        existing_dedup = db.scalar(
            select(SyncInboxDedup).where(
                or_(
                    SyncInboxDedup.event_id == event.event_id,
                    SyncInboxDedup.idempotency_key == event.idempotency_key,
                )
            )
        )

        if existing_dedup is not None:
            if existing_dedup.outcome == "accepted":
                if existing_dedup.payload_hash == payload_hash:
                    deduplicated_count += 1
                    continue
                rejected_count += 1
                errors.append(
                    SyncItemError(
                        event_id=event.event_id,
                        idempotency_key=event.idempotency_key,
                        code="IDEMPOTENCY_CONFLICT",
                        message="Idempotency key already used with a different payload.",
                    )
                )
                continue
            # Previously rejected entry: allow retry by clearing old failure marker
            db.delete(existing_dedup)
            db.flush()

        handler = EVENT_HANDLERS.get(event.event_type)
        if handler is None:
            rejected_count += 1
            errors.append(
                SyncItemError(
                    event_id=event.event_id,
                    idempotency_key=event.idempotency_key,
                    code="UNSUPPORTED_EVENT_TYPE",
                    message=f"Unsupported event_type '{event.event_type}'.",
                )
            )
            continue

        try:
            with db.begin_nested():
                handler(db, event, now, default_data_source)
                db.add(
                    SyncInboxDedup(
                        event_id=event.event_id,
                        idempotency_key=event.idempotency_key,
                        event_type=event.event_type,
                        payload_hash=payload_hash,
                        observed_at=event.observed_at,
                        received_at=now,
                        outcome="accepted",
                        error_message=None,
                    )
                )
                if state.connectivity_mode == "simulated_offline":
                    db.add(
                        SyncOutbox(
                            event_id=event.event_id,
                            event_type=event.event_type,
                            payload_json=json.dumps(event.payload, default=str),
                            status="pending",
                            attempts=0,
                            next_retry_at=None,
                            last_error="Buffered locally during offline connectivity mode.",
                            created_at=now,
                            synced_at=None,
                        )
                    )
            accepted_count += 1
        except (ValueError, KeyError, TypeError, IntegrityError, AppError) as exc:
            rejected_count += 1
            msg = str(exc.message) if isinstance(exc, AppError) else str(exc)
            errors.append(
                SyncItemError(
                    event_id=event.event_id,
                    idempotency_key=event.idempotency_key,
                    code="EVENT_REJECTED",
                    message=msg,
                )
            )
            db.add(
                SyncInboxDedup(
                    event_id=event.event_id,
                    idempotency_key=event.idempotency_key,
                    event_type=event.event_type,
                    payload_hash=payload_hash,
                    observed_at=event.observed_at,
                    received_at=now,
                    outcome="rejected",
                    error_message=msg,
                )
            )

    outbox_flushed_count = 0
    if state.connectivity_mode == "online":
        pending_outbox = db.scalars(
            select(SyncOutbox).where(SyncOutbox.status != "synced")
        ).all()
        for item in pending_outbox:
            item.status = "synced"
            item.attempts += 1
            item.synced_at = now
            item.last_error = None
            outbox_flushed_count += 1
        state.last_successful_sync_at = now
        state.last_sync_error = errors[0].message if errors else None
    else:
        state.last_sync_error = "Connectivity mode is simulated_offline; events buffered in SQLite."

    db.flush()
    pending_count = db.scalar(
        select(func.count(SyncOutbox.id)).where(SyncOutbox.status != "synced")
    ) or 0
    state.pending_events_count = int(pending_count)
    state.updated_at = now

    if state.connectivity_mode == "simulated_offline":
        batch_status = "buffered_offline"
    elif rejected_count > 0:
        batch_status = "partial"
    else:
        batch_status = "synced"

    db.add(
        SyncBatch(
            batch_id=batch_id,
            client_id=request.client_id,
            direction="bidirectional",
            accepted_count=accepted_count,
            deduplicated_count=deduplicated_count,
            rejected_count=rejected_count,
            started_at=now,
            completed_at=utc_now(),
            status=batch_status,
        )
    )

    new_readings_count = 0
    updated_incidents_count = 0
    if request.last_sync_cursor is not None:
        new_readings_count = int(
            db.scalar(
                select(func.count(SensorReading.id)).where(
                    SensorReading.ingested_at > request.last_sync_cursor
                )
            )
            or 0
        )
        updated_incidents_count = int(
            db.scalar(
                select(func.count(Incident.id)).where(
                    Incident.updated_at > request.last_sync_cursor
                )
            )
            or 0
        )

    db.commit()

    return SyncResponse(
        batch_id=batch_id,
        status=batch_status,  # type: ignore[arg-type]
        accepted_count=accepted_count,
        deduplicated_count=deduplicated_count,
        rejected_count=rejected_count,
        outbox_flushed_count=outbox_flushed_count,
        errors=errors,
        sync_status=SyncStatusSummary(
            connectivity_mode=state.connectivity_mode,  # type: ignore[arg-type]
            last_successful_sync_at=state.last_successful_sync_at,
            pending_events_count=state.pending_events_count,
            last_sync_error=state.last_sync_error,
        ),
        delta=SyncDelta(
            cursor=now,
            new_readings_count=new_readings_count,
            updated_incidents_count=updated_incidents_count,
        ),
        server_timestamp=now,
    )
