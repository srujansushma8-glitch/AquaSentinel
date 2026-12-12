"""Pipeline sensors/topology and chronological readings endpoints."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.db.database import get_db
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


@router.get("/sensors", response_model=SensorsResponse)
def get_sensors(
    ward_id: str | None = Query(default=None, description="Filter nodes by ward ID"),
    status: str | None = Query(default=None, description="Filter nodes by sensor_status"),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> SensorsResponse:
    """Return pipeline nodes, pipe connections, and latest sensor telemetry snapshots."""
    return list_sensors(db, settings.data_source, ward_id=ward_id, status=status)


@router.get("/readings", response_model=ReadingsResponse)
def get_readings(
    node_id: str | None = Query(default=None),
    ward_id: str | None = Query(default=None),
    abnormal_only: bool = Query(default=False),
    since: str | None = Query(default=None, description="UTC ISO-8601 start filter"),
    until: str | None = Query(default=None, description="UTC ISO-8601 end filter"),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReadingsResponse:
    """Return chronological flow and pressure readings ordered newest-first."""
    since_dt = _parse_optional_utc(since, "since")
    until_dt = _parse_optional_utc(until, "until")
    return list_readings(
        db,
        settings.data_source,
        node_id=node_id,
        ward_id=ward_id,
        abnormal_only=abnormal_only,
        since=since_dt,
        until=until_dt,
        limit=limit,
    )
