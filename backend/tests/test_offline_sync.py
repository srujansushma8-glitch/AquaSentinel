"""Tests for offline-first buffering, idempotent dedup, timestamp ordering, and reconnect sync."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def _utc_str(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def test_sync_deduplication_and_idempotency_conflict(client: TestClient) -> None:
    t1 = datetime.now(timezone.utc) + timedelta(minutes=1)
    event = {
        "event_id": "evt-sync-test-001",
        "idempotency_key": "idem-sync-test-001",
        "event_type": "sensor_reading",
        "observed_at": _utc_str(t1),
        "sequence_no": 500,
        "payload": {
            "node_id": "node-104",
            "flow_lps": 40.5,
            "pressure_bar": 2.02,
            "status": "critical",
            "is_abnormal": True,
            "anomaly_reason": "Sync batch telemetry test",
        },
    }

    first = client.post("/api/sync", json={"client_id": "pytest-client", "events": [event]})
    assert first.status_code == 200
    assert first.json()["accepted_count"] == 1
    assert first.json()["deduplicated_count"] == 0

    # Replay exact same event -> deduplicated, not inserted twice
    replay = client.post("/api/sync", json={"client_id": "pytest-client", "events": [event]})
    assert replay.status_code == 200
    assert replay.json()["accepted_count"] == 0
    assert replay.json()["deduplicated_count"] == 1

    # Reuse idempotency key with modified payload -> flagged conflict
    tampered = {
        **event,
        "event_id": "evt-sync-test-002",
        "payload": {**event["payload"], "flow_lps": 99.9},
    }
    conflict = client.post("/api/sync", json={"client_id": "pytest-client", "events": [tampered]})
    assert conflict.status_code == 200
    assert conflict.json()["rejected_count"] == 1
    assert conflict.json()["errors"][0]["code"] == "IDEMPOTENCY_CONFLICT"


def test_offline_buffering_out_of_order_replay_and_reconnect_flush(client: TestClient) -> None:
    now = datetime.now(timezone.utc)

    # 1. Simulate network outage
    offline_res = client.post(
        "/api/sync",
        json={
            "client_id": "edge-sim-01",
            "connectivity_action": "go_offline",
            "events": [
                {
                    "event_id": "evt-off-newer",
                    "idempotency_key": "idem-off-newer",
                    "event_type": "sensor_reading",
                    "observed_at": _utc_str(now - timedelta(minutes=1)),
                    "sequence_no": 2,
                    "payload": {
                        "node_id": "node-105",
                        "flow_lps": 38.4,
                        "pressure_bar": 3.22,
                        "status": "normal",
                        "is_abnormal": False,
                    },
                },
                {
                    "event_id": "evt-off-older",
                    "idempotency_key": "idem-off-older",
                    "event_type": "sensor_reading",
                    "observed_at": _utc_str(now - timedelta(minutes=25)),
                    "sequence_no": 1,
                    "payload": {
                        "node_id": "node-105",
                        "flow_lps": 37.9,
                        "pressure_bar": 3.18,
                        "status": "normal",
                        "is_abnormal": False,
                    },
                },
            ],
        },
    )
    assert offline_res.status_code == 200
    body = offline_res.json()
    assert body["status"] == "buffered_offline"
    assert body["accepted_count"] == 2
    assert body["sync_status"]["connectivity_mode"] == "simulated_offline"
    assert body["sync_status"]["pending_events_count"] == 2

    # 2. Verify /api/health reflects offline mode & 2 pending events
    health = client.get("/api/health").json()
    assert health["connectivity_mode"] == "simulated_offline"
    assert health["pending_events"] == 2

    # 3. Verify readings sorted chronologically despite out-of-order batch input
    readings = client.get("/api/readings", params={"node_id": "node-105"}).json()["readings"]
    idx_newer = next(i for i, r in enumerate(readings) if r["event_id"] == "evt-off-newer")
    idx_older = next(i for i, r in enumerate(readings) if r["event_id"] == "evt-off-older")
    assert idx_newer < idx_older

    # 4. Reconnect and flush SQLite outbox + include one invalid sibling to confirm isolation
    reconnect = client.post(
        "/api/sync",
        json={
            "client_id": "edge-sim-01",
            "connectivity_action": "go_online",
            "events": [
                {
                    "event_id": "evt-ack-001",
                    "idempotency_key": "idem-ack-001",
                    "event_type": "incident_acknowledge",
                    "observed_at": _utc_str(now),
                    "sequence_no": 3,
                    "payload": {
                        "incident_id": "inc-2026-003",
                        "status": "acknowledged",
                        "notes": "Operator queued ack during offline window.",
                    },
                },
                {
                    "event_id": "evt-bad-node",
                    "idempotency_key": "idem-bad-node",
                    "event_type": "sensor_reading",
                    "observed_at": _utc_str(now),
                    "sequence_no": 4,
                    "payload": {
                        "node_id": "non-existent-node",
                        "flow_lps": 10.0,
                        "pressure_bar": 2.0,
                    },
                },
            ],
        },
    )
    assert reconnect.status_code == 200
    rec_body = reconnect.json()
    assert rec_body["status"] == "partial"
    assert rec_body["accepted_count"] == 1
    assert rec_body["rejected_count"] == 1
    assert rec_body["outbox_flushed_count"] == 2
    assert rec_body["sync_status"]["connectivity_mode"] == "online"
    assert rec_body["sync_status"]["pending_events_count"] == 0

    inc_detail = client.get("/api/incidents/inc-2026-003").json()
    assert inc_detail["incident"]["status"] == "acknowledged"

    diag = client.get("/api/sync/status")
    assert diag.status_code == 200
    diag_body = diag.json()
    assert diag_body["sync_status"]["pending_events_count"] == 0
    assert len(diag_body["recent_batches"]) >= 2


def test_stale_offline_replay_does_not_overwrite_newer_node_last_seen(client: TestClient) -> None:
    sensors_before = client.get("/api/sensors").json()["nodes"]
    target = next(n for n in sensors_before if n["id"] == "node-103")
    original_last_seen = target["last_seen_at"]

    old_ts = (datetime.now(timezone.utc) - timedelta(hours=12)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    res = client.post(
        "/api/sync",
        json={
            "client_id": "late-replay-node",
            "events": [
                {
                    "event_id": "evt-stale-103",
                    "idempotency_key": "idem-stale-103",
                    "event_type": "sensor_reading",
                    "observed_at": old_ts,
                    "sequence_no": 0,
                    "payload": {
                        "node_id": "node-103",
                        "flow_lps": 88.0,
                        "pressure_bar": 3.7,
                        "status": "normal",
                        "is_abnormal": False,
                    },
                }
            ],
        },
    )
    assert res.status_code == 200
    assert res.json()["accepted_count"] == 1

    sensors_after = client.get("/api/sensors").json()["nodes"]
    target_after = next(n for n in sensors_after if n["id"] == "node-103")
    assert target_after["last_seen_at"] == original_last_seen

