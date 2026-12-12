"""Integration adapter for Srujan's live simulation & intelligence engine."""

from __future__ import annotations

import httpx

from app.adapters.base import SimulationSnapshot
from app.core.config import Settings
from app.core.errors import AppError


class SrujanEngineAdapter:
    """Pull adapter targeting Srujan's documented HTTP snapshot endpoint."""

    source_name = "srujan_engine"

    def __init__(self, settings: Settings) -> None:
        self._base_url = settings.srujan_engine_url.rstrip("/")

    def load_initial_snapshot(self) -> SimulationSnapshot:
        """Fetch an initial simulation snapshot from Srujan's engine service."""
        if not self._base_url:
            raise AppError(
                status_code=503,
                code="UPSTREAM_UNAVAILABLE",
                message="AQUASENTINEL_SRUJAN_ENGINE_URL is not configured yet.",
                details={"hint": "Set AQUASENTINEL_DATA_SOURCE=mock_adapter or push via POST /api/sync."},
            )
        try:
            response = httpx.get(f"{self._base_url}/snapshot", timeout=5.0)
            response.raise_for_status()
            payload = response.json()
        except httpx.HTTPError as exc:
            raise AppError(
                status_code=503,
                code="UPSTREAM_UNAVAILABLE",
                message="Failed to reach Srujan's simulation engine.",
                details={"error": str(exc)},
            ) from exc

        return SimulationSnapshot(
            data_source=self.source_name,
            wards=payload.get("wards", []),
            nodes=payload.get("nodes", []),
            edges=payload.get("edges", []),
            readings=payload.get("readings", []),
            incidents=payload.get("incidents", []),
            incident_history=payload.get("incident_history", []),
            priorities=payload.get("priorities", []),
            recommendations=payload.get("recommendations", []),
        )
