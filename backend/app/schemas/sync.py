"""Offline-first synchronization, health check, and system status schemas."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import Field, field_validator

from app.schemas.common import APIModel, UTCTimestamp


def _strip_non_blank(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be blank.")
    return cleaned


class DatabaseHealth(APIModel):
    """SQLite database health diagnostics."""

    status: Literal["connected", "error"]
    journal_mode: str


class HealthResponse(APIModel):
    """Response wrapper for GET /api/health."""

    status: Literal["ok", "degraded"]
    service: str
    version: str
    database: DatabaseHealth
    data_source: str
    connectivity_mode: Literal["online", "simulated_offline"]
    last_sync_at: UTCTimestamp | None = None
    pending_events: int
    timestamp: UTCTimestamp


class SyncEventIn(APIModel):
    """Single idempotent event pushed to POST /api/sync."""

    event_id: str = Field(min_length=1, max_length=128)
    idempotency_key: str = Field(min_length=1, max_length=128)
    event_type: Literal[
        "sensor_reading",
        "incident_upsert",
        "priority_update",
        "recommendation_upsert",
        "incident_acknowledge",
    ]
    observed_at: UTCTimestamp
    sequence_no: int = Field(default=0, ge=0)
    payload: dict[str, Any]

    @field_validator("event_id", "idempotency_key")
    @classmethod
    def validate_identifiers(cls, value: str, info: Any) -> str:
        return _strip_non_blank(value, str(info.field_name))


class SyncPushRequest(APIModel):
    """Batch offline synchronization payload."""

    client_id: str = Field(min_length=1, max_length=128)
    last_sync_cursor: UTCTimestamp | None = None
    connectivity_action: Literal["sync", "go_offline", "go_online"] = "sync"
    events: list[SyncEventIn] = Field(default_factory=list, max_length=500)

    @field_validator("client_id")
    @classmethod
    def validate_client_id(cls, value: str) -> str:
        return _strip_non_blank(value, "client_id")


class SyncItemError(APIModel):
    """Per-item rejection info without failing valid batch siblings."""

    event_id: str
    idempotency_key: str
    code: str
    message: str


class SyncStatusSummary(APIModel):
    """Current synchronization engine diagnostics."""

    connectivity_mode: Literal["online", "simulated_offline"]
    last_successful_sync_at: UTCTimestamp | None = None
    pending_events_count: int
    last_sync_error: str | None = None


class SyncDelta(APIModel):
    """Delta counts and latest cursor returned during pull/bidirectional sync."""

    cursor: UTCTimestamp
    new_readings_count: int
    updated_incidents_count: int


class SyncResponse(APIModel):
    """Response wrapper for POST /api/sync."""

    batch_id: str
    status: Literal["synced", "buffered_offline", "partial"]
    accepted_count: int
    deduplicated_count: int
    rejected_count: int
    outbox_flushed_count: int
    errors: list[SyncItemError]
    sync_status: SyncStatusSummary
    delta: SyncDelta
    server_timestamp: UTCTimestamp
