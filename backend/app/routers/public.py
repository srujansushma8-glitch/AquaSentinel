"""Public read-only landing network preview endpoint (no user/PII exposure)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.schemas.public import PublicNetworkPreviewResponse
from app.services.public_preview_service import get_public_network_preview

router = APIRouter(prefix="/api/public", tags=["Public Preview"])


@router.get("/network-preview", response_model=PublicNetworkPreviewResponse)
def get_network_preview(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> PublicNetworkPreviewResponse:
    """Return non-sensitive simulated Bengaluru GIS network data for the landing page."""
    return get_public_network_preview(db, settings.data_source)
