"""Leak incident list and detail endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.incidents import IncidentDetailResponse, IncidentsListResponse
from app.services.incident_service import get_incident_detail, list_incidents

router = APIRouter(prefix="/api", tags=["Incidents"])


@router.get("/incidents", response_model=IncidentsListResponse)
def get_incidents(
    ward_id: str | None = Query(default=None),
    severity: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentsListResponse:
    """Return active and historical leak incidents ordered by Srujan priority rank."""
    return list_incidents(
        db,
        settings.data_source,
        ward_id=ward_id,
        severity=severity,
        status=status,
    )


@router.get("/incidents/{incident_id}", response_model=IncidentDetailResponse)
def get_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> IncidentDetailResponse:
    """Return detailed incident dossier including node, ward, priority, recommendations, and history."""
    return get_incident_detail(db, incident_id, settings.data_source)
