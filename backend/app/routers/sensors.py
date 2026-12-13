"""Pipeline sensors/topology and chronological readings endpoints with RBAC scoping."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.deps import get_current_user
from app.core.errors import AppError
from app.db.database import get_db
from app.db.models import PipelineNode, User
from app.schemas.common import validate_utc_timestamp
from app.schemas.readings import ReadingsResponse
from app.schemas.topology import SensorsResponse
from app.services.telemetry_service import list_readings
from app.services.topology_service import list_sensors

router = APIRouter(prefix="/api", tags=["Sensors & Telemetry"])


def _parse_optional_utc(value: str | None, field: str) -> datetime | None:
    if not value:
        return None
    try:
        return validate_utc_timestamp(value)
    except ValueError as exc:
        raise AppError(
            status_code=422,
            code="VALIDATION_ERROR",
            message=f"Invalid '{field}' timestamp: {exc}",
            details={"field": field},
        ) from exc


def _resolve_ward_scope(current_user: User, requested_ward_id: str | None) -> str | None:
    if current_user.role in ("ward_engineer", "field_crew"):
        if not current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message="Account has no assigned ward scope.",
            )
        if requested_ward_id and requested_ward_id != current_user.assigned_ward_id:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message=f"Access denied to ward '{requested_ward_id}'. Scoped to '{current_user.assigned_ward_id}'.",
            )
        return current_user.assigned_ward_id
    return requested_ward_id


@router.get("/sensors", response_model=SensorsResponse)
def get_sensors(
    ward_id: str | None = Query(default=None, max_length=64, description="Filter nodes by ward ID"),
    status: Literal["online", "degraded", "offline"] | None = Query(
        default=None, description="Filter nodes by sensor_status"
    ),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> SensorsResponse:
    """Return pipeline nodes, pipe connections, and latest sensor telemetry snapshots."""
    scoped_ward = _resolve_ward_scope(current_user, ward_id)
    return list_sensors(
        db,
        settings.data_source,
        ward_id=scoped_ward,
        status=status,
        limit=limit,
        offset=offset,
    )


@router.get("/readings", response_model=ReadingsResponse)
def get_readings(
    node_id: str | None = Query(default=None, max_length=64),
    ward_id: str | None = Query(default=None, max_length=64),
    abnormal_only: bool = Query(default=False),
    since: str | None = Query(default=None, description="UTC ISO-8601 start filter"),
    until: str | None = Query(default=None, description="UTC ISO-8601 end filter"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReadingsResponse:
    """Return chronological flow and pressure readings ordered newest-first."""
    scoped_ward = _resolve_ward_scope(current_user, ward_id)
    if node_id and scoped_ward:
        node = db.get(PipelineNode, node_id)
        if node is not None and node.ward_id != scoped_ward:
            raise AppError(
                status_code=403,
                code="FORBIDDEN",
                message=f"Access denied to node '{node_id}' outside assigned ward '{scoped_ward}'.",
            )

    since_dt = _parse_optional_utc(since, "since")
    until_dt = _parse_optional_utc(until, "until")
    if since_dt is not None and until_dt is not None and since_dt > until_dt:
        raise AppError(
            status_code=422,
            code="VALIDATION_ERROR",
            message="'since' timestamp must be earlier than or equal to 'until'.",
            details={"since": since, "until": until},
        )
    return list_readings(
        db,
        settings.data_source,
        node_id=node_id,
        ward_id=scoped_ward,
        abnormal_only=abnormal_only,
        since=since_dt,
        until=until_dt,
        limit=limit,
        offset=offset,
    )
