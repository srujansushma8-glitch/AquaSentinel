"""Leak incident query services with ward, priority, history, and recommendation joins."""

from __future__ import annotations

import json
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import AppError
from app.db.models import (
    Incident,
    IncidentHistory,
    IncidentPriority,
    PipelineNode,
    RepairRecommendation,
    Ward,
)
from app.schemas.common import utc_now
from app.schemas.incidents import (
    IncidentDetailResponse,
    IncidentHistoryOut,
    IncidentOut,
    IncidentsListResponse,
)
from app.schemas.priorities import ComparisonMethod, EquityBreakdown, PriorityOut
from app.schemas.recommendations import RepairRecommendationOut
from app.services.topology_service import build_ward_summary, list_sensors


def _compute_duration_minutes(inc: Incident, now: datetime) -> int:
    end = inc.resolved_at or now
    return max(0, int((end - inc.started_at).total_seconds() // 60))


def _to_incident_out(
    inc: Incident,
    ward_name: str,
    priority: IncidentPriority | None,
    now: datetime,
) -> IncidentOut:
    return IncidentOut(
        id=inc.id,
        node_id=inc.node_id,
        edge_id=inc.edge_id,
        ward_id=inc.ward_id,
        ward_name=ward_name,
        title=inc.title,
        severity=inc.severity,
        status=inc.status,
        leak_likelihood=inc.leak_likelihood,
        estimated_loss_lph=inc.estimated_loss_lph,
        human_impact_score=inc.human_impact_score,
        affected_population=inc.affected_population,
        started_at=inc.started_at,
        updated_at=inc.updated_at,
        resolved_at=inc.resolved_at,
        duration_minutes=_compute_duration_minutes(inc, now),
        priority_score=priority.priority_score if priority else None,
        priority_rank=priority.priority_rank if priority else None,
        data_source=inc.data_source,
    )


def _to_priority_out(p: IncidentPriority, inc: Incident, ward_name: str) -> PriorityOut:
    return PriorityOut(
        incident_id=inc.id,
        incident_title=inc.title,
        ward_id=inc.ward_id,
        ward_name=ward_name,
        severity=inc.severity,
        priority_score=p.priority_score,
        priority_rank=p.priority_rank,
        scoring_model=p.scoring_model,
        equity_breakdown=EquityBreakdown(**json.loads(p.equity_breakdown_json)),
        rationale=p.rationale,
        comparison_methods=[
            ComparisonMethod(**row) for row in json.loads(p.comparison_methods_json)
        ],
        computed_at=p.computed_at,
        data_source=p.data_source,
    )


def list_incidents(
    db: Session,
    data_source: str,
    ward_id: str | None = None,
    severity: str | None = None,
    status: str | None = None,
    allowed_incident_ids: set[str] | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> IncidentsListResponse:
    """List incidents joined with ward metadata and Srujan priority rank."""
    if allowed_incident_ids is not None and not allowed_incident_ids:
        return IncidentsListResponse(
            data_source=data_source,
            count=0,
            critical_count=0,
            total_estimated_loss_lph=0.0,
            incidents=[],
        )

    now = utc_now()
    stmt = (
        select(Incident)
        .options(joinedload(Incident.ward), joinedload(Incident.priority))
        .order_by(Incident.started_at.desc())
    )
    if ward_id:
        stmt = stmt.where(Incident.ward_id == ward_id)
    if severity:
        stmt = stmt.where(Incident.severity == severity)
    if status:
        stmt = stmt.where(Incident.status == status)
    if allowed_incident_ids is not None:
        stmt = stmt.where(Incident.id.in_(allowed_incident_ids))

    rows = db.scalars(stmt).unique().all()
    items = [
        _to_incident_out(inc, inc.ward.name if inc.ward else inc.ward_id, inc.priority, now)
        for inc in rows
    ]
    items.sort(key=lambda x: (x.priority_rank if x.priority_rank is not None else 9999, -x.human_impact_score))

    critical_count = sum(1 for i in items if i.severity == "critical" and i.status != "resolved")
    total_loss_lph = round(
        sum(i.estimated_loss_lph for i in items if i.status != "resolved"), 2
    )
    if offset > 0 or limit is not None:
        end = offset + limit if limit is not None else None
        items = items[offset:end]

    return IncidentsListResponse(
        data_source=data_source,
        count=len(items),
        critical_count=critical_count,
        total_estimated_loss_lph=total_loss_lph,
        incidents=items,
    )


def get_incident_detail(db: Session, incident_id: str, data_source: str) -> IncidentDetailResponse:
    """Return full dossier for a single incident or raise structured NOT_FOUND."""
    now = utc_now()
    inc = db.scalar(
        select(Incident)
        .where(Incident.id == incident_id)
        .options(
            joinedload(Incident.ward),
            joinedload(Incident.priority),
            joinedload(Incident.recommendations),
            joinedload(Incident.history),
        )
    )
    if inc is None:
        raise AppError(
            status_code=404,
            code="NOT_FOUND",
            message=f"Incident '{incident_id}' was not found.",
            details={"incident_id": incident_id},
        )

    ward_name = inc.ward.name if inc.ward else inc.ward_id
    sensors_snapshot = list_sensors(db, data_source)
    node_out = next((n for n in sensors_snapshot.nodes if n.id == inc.node_id), None)
    if node_out is None:
        raise AppError(
            status_code=404,
            code="NOT_FOUND",
            message=f"Associated pipeline node '{inc.node_id}' was not found.",
        )

    node_count = int(
        db.scalar(
            select(func.count(PipelineNode.id)).where(PipelineNode.ward_id == inc.ward_id)
        )
        or 0
    )
    active_inc_count = int(
        db.scalar(
            select(func.count(Incident.id)).where(
                Incident.ward_id == inc.ward_id, Incident.status != "resolved"
            )
        )
        or 0
    )
    ward_out = build_ward_summary(inc.ward, node_count, active_inc_count)

    priority_out = (
        _to_priority_out(inc.priority, inc, ward_name) if inc.priority is not None else None
    )

    rec_outs = [
        RepairRecommendationOut(
            id=rec.id,
            incident_id=rec.incident_id,
            incident_title=inc.title,
            ward_name=ward_name,
            priority_rank=inc.priority.priority_rank if inc.priority else None,
            team_id=rec.team_id,
            team_name=rec.team_name,
            specialty=rec.specialty,
            availability_status=rec.availability_status,
            skill_match_score=rec.skill_match_score,
            distance_km=rec.distance_km,
            estimated_eta_min=rec.estimated_eta_min,
            rationale=rec.rationale,
            advisory_only=True,
            created_at=rec.created_at,
            data_source=rec.data_source,
        )
        for rec in sorted(inc.recommendations, key=lambda r: (-r.skill_match_score, r.distance_km))
    ]

    history_outs = [
        IncidentHistoryOut(
            id=h.id,
            incident_id=h.incident_id,
            event_type=h.event_type,
            status=h.status,
            severity=h.severity,
            notes=h.notes,
            observed_at=h.observed_at,
            actor=h.actor,
            source=h.source,
        )
        for h in sorted(inc.history, key=lambda item: (item.observed_at, item.id), reverse=True)
    ]

    return IncidentDetailResponse(
        incident=_to_incident_out(inc, ward_name, inc.priority, now),
        node=node_out,
        ward=ward_out,
        priority=priority_out,
        recommendations=rec_outs,
        history=history_outs,
    )
