"""Leak incident list, detail, approval, and field repair status endpoints with RBAC."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import get_current_user, require_roles
from app.core.errors import AppError
from app.db.database import get_db
from app.db.models import Incident, IncidentHistory, RepairRecommendation, User
from app.schemas.auth import RepairStatusUpdateRequest
from app.schemas.common import utc_now
from app.schemas.incidents import IncidentDetailResponse, IncidentsListResponse
from app.services.incident_service import get_incident_detail, list_incidents

router = APIRouter(prefix="/api", tags=["Incidents"])


def _assigned_incident_ids_for_crew(db: Session, team_id: str | None) -> set[str]:
    if not team_id:
        return set()
    rows = db.scalars(
        select(RepairRecommendation.incident_id).where(
            RepairRecommendation.team_id == team_id
        )
    ).all()
    return set(rows)


@router.get("/incidents", response_model=IncidentsListResponse)
def get_incidents(
    ward_id: str | None = Query(default=None, max_length=64),
    severity: Literal["critical", "high", "medium", "low"] | None = Query(default=None),
    status: Literal["active", "investigating", "acknowledged", "resolved"] | None = Query(
        default=None
    ),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentsListResponse:
    """Return active and historical leak incidents scoped by user role."""
    scoped_ward = ward_id
    if current_user.role == "ward_engineer":
        if not current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Account has no assigned ward scope.",
            )
        if ward_id and ward_id != current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message=f"Access denied to ward '{ward_id}'.",
            )
        scoped_ward = current_user.assigned_ward_id

    allowed_ids: set[str] | None = None
    if current_user.role == "field_crew":
        allowed_ids = _assigned_incident_ids_for_crew(db, current_user.assigned_team_id)

    return list_incidents(
        db,
        settings.data_source,
        ward_id=scoped_ward,
        severity=severity,
        status=status,
        allowed_incident_ids=allowed_ids,
        limit=limit,
        offset=offset,
    )


@router.get("/incidents/{incident_id}", response_model=IncidentDetailResponse)
def get_incident(
    incident_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentDetailResponse:
    """Return detailed incident dossier with strict RBAC boundary checks."""
    detail = get_incident_detail(db, incident_id, settings.data_source)
    if current_user.role == "ward_engineer" and detail.incident.ward_id != current_user.assigned_ward_id:
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Access denied to incident outside your assigned ward.",
        )
    if current_user.role == "field_crew":
        assigned_ids = _assigned_incident_ids_for_crew(db, current_user.assigned_team_id)
        if detail.incident.id not in assigned_ids:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Access denied to incident not assigned to your repair crew.",
            )
    return detail


@router.post("/incidents/{incident_id}/approve", response_model=IncidentDetailResponse)
def approve_incident_repair(
    incident_id: str,
    current_user: User = Depends(require_roles("system_admin", "city_engineer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentDetailResponse:
    """Approve repair dispatch (System Administrator and City Engineer only)."""
    inc = db.get(Incident, incident_id)
    if inc is None:
        raise AppError(status_code=404, code="NOT_FOUND", message=f"Incident '{incident_id}' not found.")
    if inc.status == "resolved":
        raise AppError(
            status_code=409,
            code="INVALID_STATE_TRANSITION",
            message=f"Incident '{incident_id}' is already resolved and cannot be approved for dispatch.",
        )

    now = utc_now()
    inc.status = "investigating"
    inc.updated_at = now
    db.add(
        IncidentHistory(
            incident_id=inc.id,
            event_type="repair_approved",
            status=inc.status,
            severity=inc.severity,
            notes=f"Repair dispatch approved by {current_user.full_name} ({current_user.employee_id}).",
            observed_at=now,
            actor=current_user.employee_id,
            source="rbac_api",
        )
    )
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    return get_incident_detail(db, incident_id, settings.data_source)


@router.patch("/incidents/{incident_id}/repair-status", response_model=IncidentDetailResponse)
def update_repair_status(
    incident_id: str,
    body: RepairStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentDetailResponse:
    """Update incident repair progress with role & assignment validation."""
    inc = db.get(Incident, incident_id)
    if inc is None:
        raise AppError(status_code=404, code="NOT_FOUND", message=f"Incident '{incident_id}' not found.")

    if current_user.role == "ward_engineer" and inc.ward_id != current_user.assigned_ward_id:
        raise AppError(
            status_code=403,
            code="FORBIDDEN",
            message="Cannot update repair status outside your assigned ward.",
        )
    if current_user.role == "field_crew":
        assigned_ids = _assigned_incident_ids_for_crew(db, current_user.assigned_team_id)
        if inc.id not in assigned_ids:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Field crew can only update tasks assigned to their team.",
            )

    now = utc_now()
    mapped_status = "investigating" if body.status == "in_progress" else body.status
    if inc.status == "resolved" and mapped_status != "resolved":
        raise AppError(
            status_code=409,
            code="INVALID_STATE_TRANSITION",
            message=f"Incident '{incident_id}' is already resolved and cannot transition back to '{body.status}'.",
        )

    inc.status = mapped_status
    inc.updated_at = now
    if mapped_status == "resolved" and inc.resolved_at is None:
        inc.resolved_at = now

    db.add(
        IncidentHistory(
            incident_id=inc.id,
            event_type=f"repair_{body.status}",
            status=mapped_status,
            severity=inc.severity,
            notes=body.notes or f"Status updated to {body.status} by {current_user.employee_id}.",
            observed_at=now,
            actor=current_user.employee_id,
            source="rbac_api",
        )
    )
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    return get_incident_detail(db, incident_id, settings.data_source)
