"""Offline-first synchronization, health check, and system status schemas."""

from __future__ import annotations

from typing import Any, Literal

from app.schemas.common import APIModel, UTCTimestamp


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

    event_id: str
    idempotency_key: str
    event_type: Literal[
        "sensor_reading",
        "incident_upsert",
        "priority_update",
        "recommendation_upsert",
        "incident_acknowledge",
    ]
    observed_at: UTCTimestamp
    sequence_no: int = 0
    payload: dict[str, Any]


class SyncPushRequest(APIModel):
    """Batch offline synchronization payload."""

    client_id: str
    last_sync_cursor: UTCTimestamp | None = None
    connectivity_action: Literal["sync", "go_offline", "go_online"] = "sync"
    events: list[SyncEventIn] = []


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
