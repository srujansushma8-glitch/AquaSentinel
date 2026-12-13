"""Offline-first synchronization engine: idempotent dedup, UTC ordering, and outbox flush."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import func, or_, select
import math

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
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


_VALID_SENSOR_STATUSES = frozenset(
    {"normal", "warning", "critical", "online", "degraded", "offline"}
)
_VALID_INCIDENT_SEVERITIES = frozenset({"critical", "high", "medium", "low"})
_VALID_INCIDENT_STATUSES = frozenset({"active", "investigating", "acknowledged", "resolved"})


def _require_finite_float(
    value: Any,
    field_name: str,
    *,
    min_value: float | None = None,
    max_value: float | None = None,
) -> float:
    if isinstance(value, bool):
        raise ValueError(f"{field_name} must be numeric, not boolean.")
    parsed = float(value)
    if not math.isfinite(parsed):
        raise ValueError(f"{field_name} must be a finite number.")
    if min_value is not None and parsed < min_value:
        raise ValueError(f"{field_name} must be >= {min_value}.")
    if max_value is not None and parsed > max_value:
        raise ValueError(f"{field_name} must be <= {max_value}.")
    return parsed


def _require_int(value: Any, field_name: str, *, min_value: int = 0) -> int:
    if isinstance(value, bool):
        raise ValueError(f"{field_name} must be an integer, not boolean.")
    parsed = int(value)
    if parsed < min_value:
        raise ValueError(f"{field_name} must be >= {min_value}.")
    return parsed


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

    flow_lps = _require_finite_float(p["flow_lps"], "flow_lps", min_value=0.0)
    pressure_bar = _require_finite_float(p["pressure_bar"], "pressure_bar", min_value=0.0)

    status = str(p.get("status", "normal")).strip().lower()
    if status not in _VALID_SENSOR_STATUSES:
        raise ValueError(f"Invalid sensor_reading status '{status}'.")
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

    title = str(p["title"]).strip()
    if not title:
        raise ValueError("incident_upsert payload requires non-empty 'title'.")
    severity = str(p["severity"]).strip().lower()
    if severity not in _VALID_INCIDENT_SEVERITIES:
        raise ValueError(f"Invalid incident severity '{severity}'.")
    inc_status = str(p.get("status", "active")).strip().lower()
    if inc_status not in _VALID_INCIDENT_STATUSES:
        raise ValueError(f"Invalid incident status '{inc_status}'.")
    leak_likelihood = _require_finite_float(
        p["leak_likelihood"], "leak_likelihood", min_value=0.0, max_value=1.0
    )
    estimated_loss_lph = _require_finite_float(
        p["estimated_loss_lph"], "estimated_loss_lph", min_value=0.0
    )
    human_impact_score = _require_finite_float(
        p["human_impact_score"], "human_impact_score", min_value=0.0, max_value=100.0
    )
    affected_population = _require_int(p.get("affected_population", 0), "affected_population", min_value=0)

    existing = db.get(Incident, inc_id)
    if existing is None:
        existing = Incident(
            id=inc_id,
            external_id=p.get("external_id"),
            node_id=node_id,
            edge_id=p.get("edge_id"),
            ward_id=ward_id,
            title=title,
            severity=severity,
            status=inc_status,
            leak_likelihood=leak_likelihood,
            estimated_loss_lph=estimated_loss_lph,
            human_impact_score=human_impact_score,
            affected_population=affected_population,
            started_at=started_at,
            updated_at=event.observed_at,
            resolved_at=resolved_at,
            data_source=src,
        )
        db.add(existing)
    else:
        if event.observed_at >= existing.updated_at:
            existing.title = str(p.get("title", existing.title)).strip() or existing.title
            existing.severity = severity
            existing.status = inc_status
            existing.leak_likelihood = leak_likelihood
            existing.estimated_loss_lph = estimated_loss_lph
            existing.human_impact_score = human_impact_score
            existing.affected_population = affected_population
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

    if not isinstance(p["equity_breakdown"], dict):
        raise ValueError("priority_update 'equity_breakdown' must be an object.")
    comparison_methods = p.get("comparison_methods", [])
    if not isinstance(comparison_methods, list):
        raise ValueError("priority_update 'comparison_methods' must be a list.")
    priority_score = _require_finite_float(p["priority_score"], "priority_score", min_value=0.0)
    priority_rank = _require_int(p["priority_rank"], "priority_rank", min_value=1)
    rationale = str(p["rationale"]).strip()
    if not rationale:
        raise ValueError("priority_update payload requires non-empty 'rationale'.")

    breakdown_json = json.dumps(p["equity_breakdown"])
    comparison_json = json.dumps(comparison_methods)

    if existing is None:
        db.add(
            IncidentPriority(
                incident_id=inc_id,
                priority_score=priority_score,
                priority_rank=priority_rank,
                scoring_model=str(p.get("scoring_model", "srujan-equity-v1")),
                equity_breakdown_json=breakdown_json,
                rationale=rationale,
                comparison_methods_json=comparison_json,
                computed_at=computed_at,
                data_source=src,
            )
        )
    elif computed_at >= existing.computed_at:
        existing.priority_score = priority_score
        existing.priority_rank = priority_rank
        existing.scoring_model = str(p.get("scoring_model", existing.scoring_model))
        existing.equity_breakdown_json = breakdown_json
        existing.rationale = rationale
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

    team_id = str(p["team_id"]).strip()
    team_name = str(p["team_name"]).strip()
    if not team_id or not team_name:
        raise ValueError("recommendation_upsert requires non-empty 'team_id' and 'team_name'.")
    skill_match_score = _require_finite_float(
        p["skill_match_score"], "skill_match_score", min_value=0.0, max_value=1.0
    )
    distance_km = _require_finite_float(p["distance_km"], "distance_km", min_value=0.0)
    estimated_eta_min = _require_int(p["estimated_eta_min"], "estimated_eta_min", min_value=0)

    src = str(p.get("data_source", data_source))
    existing = db.get(RepairRecommendation, rec_id)
    if existing is None:
        db.add(
            RepairRecommendation(
                id=rec_id,
                incident_id=inc_id,
                team_id=team_id,
                team_name=team_name,
                specialty=str(p["specialty"]),
                availability_status=str(p["availability_status"]),
                skill_match_score=skill_match_score,
                distance_km=distance_km,
                estimated_eta_min=estimated_eta_min,
                rationale=str(p["rationale"]),
                advisory_only=True,
                created_at=event.observed_at,
                data_source=src,
            )
        )
    else:
        existing.availability_status = str(p.get("availability_status", existing.availability_status))
        existing.skill_match_score = _require_finite_float(
            p.get("skill_match_score", existing.skill_match_score),
            "skill_match_score",
            min_value=0.0,
            max_value=1.0,
        )
        existing.distance_km = _require_finite_float(
            p.get("distance_km", existing.distance_km), "distance_km", min_value=0.0
        )
        existing.estimated_eta_min = _require_int(
            p.get("estimated_eta_min", existing.estimated_eta_min),
            "estimated_eta_min",
            min_value=0,
        )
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
        existing_dedups = db.scalars(
            select(SyncInboxDedup).where(
                or_(
                    SyncInboxDedup.event_id == event.event_id,
                    SyncInboxDedup.idempotency_key == event.idempotency_key,
                )
            )
        ).all()

        accepted_matches = [d for d in existing_dedups if d.outcome == "accepted"]
        if accepted_matches:
            if all(d.payload_hash == payload_hash for d in accepted_matches):
                deduplicated_count += 1
                continue
            rejected_count += 1
            errors.append(
                SyncItemError(
                    event_id=event.event_id,
                    idempotency_key=event.idempotency_key,
                    code="IDEMPOTENCY_CONFLICT",
                    message="Idempotency key or event ID already used with a different payload.",
                )
            )
            continue

        if existing_dedups:
            # Previously rejected entry: allow retry by clearing old failure markers
            for stale_dedup in existing_dedups:
                db.delete(stale_dedup)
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
            try:
                with db.begin_nested():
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
            except IntegrityError:
                # Duplicate colliding rejected keys in the same batch should never poison commit
                pass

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

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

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
