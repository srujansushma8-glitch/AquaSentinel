"""Integration tests for validation, error handling, transaction safety, pagination, and sync."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def _utc_str(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def _login(tc: TestClient, identifier: str, password: str) -> dict[str, str]:
    res = tc.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password, "remember_me": False},
    )
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_auth_validation_inactive_account_conflicts_and_user_pagination(
    test_settings: Settings,
) -> None:
    app = create_app(test_settings)
    with TestClient(app) as tc:
        # Whitespace identifier and bad password errors
        blank = tc.post(
            "/api/auth/login",
            json={"identifier": "   ", "password": "Password123!"},
        )
        assert blank.status_code == 422
        assert blank.json()["error"]["code"] == "VALIDATION_ERROR"

        bad_creds = tc.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": "wrong-password"},
        )
        assert bad_creds.status_code == 401
        assert bad_creds.json()["error"]["code"] == "AUTH_FAILED"

        admin_h = _login(tc, "AS-ADM-001", test_settings.demo_admin_password)

        # Invalid email format rejected with 422
        bad_email = tc.post(
            "/api/auth/users",
            headers=admin_h,
            json={
                "employee_id": "AS-ENG-900",
                "email": "not-an-email",
                "full_name": "Bad Email User",
                "role": "ward_engineer",
                "password": "StrongPassword!9",
                "assigned_ward_id": "ward-01",
            },
        )
        assert bad_email.status_code == 422
        assert bad_email.json()["error"]["code"] == "VALIDATION_ERROR"

        # Provision active user -> 201, duplicate -> 409 CONFLICT
        payload = {
            "employee_id": "AS-ENG-901",
            "email": "ward.one@aquasentinel.test",
            "full_name": "Ward One Engineer",
            "role": "ward_engineer",
            "password": "StrongPassword!9",
            "assigned_ward_id": "ward-01",
        }
        created = tc.post("/api/auth/users", headers=admin_h, json=payload)
        assert created.status_code == 201, created.text
        created_id = created.json()["id"]

        dup = tc.post("/api/auth/users", headers=admin_h, json=payload)
        assert dup.status_code == 409
        assert dup.json()["error"]["code"] == "CONFLICT"

        # Pagination & role filter on /api/auth/users
        page1 = tc.get(
            "/api/auth/users",
            headers=admin_h,
            params={"limit": 2, "offset": 0},
        )
        page2 = tc.get(
            "/api/auth/users",
            headers=admin_h,
            params={"limit": 2, "offset": 2},
        )
        assert page1.status_code == 200 and page2.status_code == 200
        ids1 = {u["id"] for u in page1.json()["users"]}
        ids2 = {u["id"] for u in page2.json()["users"]}
        assert len(ids1) == 2
        assert ids1.isdisjoint(ids2)

        ward_users = tc.get(
            "/api/auth/users",
            headers=admin_h,
            params={"role": "ward_engineer", "is_active": True},
        )
        assert ward_users.status_code == 200
        assert all(u["role"] == "ward_engineer" and u["is_active"] for u in ward_users.json()["users"])

        # Deactivate user -> login denied with 403 ACCOUNT_DISABLED
        deact = tc.patch(
            f"/api/auth/users/{created_id}",
            headers=admin_h,
            json={"is_active": False},
        )
        assert deact.status_code == 200
        assert deact.json()["is_active"] is False

        disabled_login = tc.post(
            "/api/auth/login",
            json={"identifier": "ward.one@aquasentinel.test", "password": "StrongPassword!9"},
        )
        assert disabled_login.status_code == 403
        assert disabled_login.json()["error"]["code"] == "ACCOUNT_DISABLED"


def test_demo_auth_disabled_flag_rejects_demo_login(tmp_path: Path) -> None:
    no_demo = Settings(
        env="test",
        db_path=str(tmp_path / "no_demo.db"),
        data_source="mock_adapter",
        seed_on_startup=True,
        enable_demo_auth=False,
    )
    app = create_app(no_demo)
    with TestClient(app) as tc:
        accounts = tc.get("/api/auth/demo-accounts")
        assert accounts.status_code == 200
        assert accounts.json()["demo_enabled"] is False
        assert accounts.json()["accounts"] == []

        attempt = tc.post("/api/auth/demo-login", json={"role": "city_engineer"})
        assert attempt.status_code == 403
        assert attempt.json()["error"]["code"] == "DEMO_DISABLED"


def test_filter_validation_and_pagination_across_read_endpoints(client: TestClient) -> None:
    # Invalid enum filters and inverted time range return 422 VALIDATION_ERROR
    assert client.get("/api/incidents", params={"severity": "extreme"}).status_code == 422
    assert client.get("/api/incidents", params={"status": "deleted"}).status_code == 422
    assert client.get("/api/priorities", params={"severity": "unknown"}).status_code == 422
    assert client.get("/api/sensors", params={"status": "broken"}).status_code == 422

    now = datetime.now(timezone.utc)
    bad_range = client.get(
        "/api/readings",
        params={"since": _utc_str(now), "until": _utc_str(now - timedelta(hours=2))},
    )
    assert bad_range.status_code == 422
    assert bad_range.json()["error"]["code"] == "VALIDATION_ERROR"

    # Incidents pagination preserves full priority order
    full_inc = client.get("/api/incidents").json()["incidents"]
    p1_inc = client.get("/api/incidents", params={"limit": 2, "offset": 0}).json()
    p2_inc = client.get("/api/incidents", params={"limit": 2, "offset": 2}).json()
    assert [i["id"] for i in p1_inc["incidents"]] == [i["id"] for i in full_inc[:2]]
    assert [i["id"] for i in p2_inc["incidents"]] == [i["id"] for i in full_inc[2:4]]
    assert p1_inc["count"] == 2

    # Priorities filtering and pagination preserve Srujan scores
    full_prio = client.get("/api/priorities").json()["priorities"]
    paged_prio = client.get("/api/priorities", params={"limit": 2, "offset": 1}).json()
    assert paged_prio["count"] == 2
    assert [p["incident_id"] for p in paged_prio["priorities"]] == [
        p["incident_id"] for p in full_prio[1:3]
    ]
    ward_prio = client.get("/api/priorities", params={"ward_id": "ward-02"}).json()
    assert ward_prio["count"] >= 1
    assert all(p["ward_id"] == "ward-02" for p in ward_prio["priorities"])

    # Recommendations pagination & filters
    recs_page = client.get("/api/recommendations", params={"limit": 2, "offset": 1}).json()
    assert recs_page["count"] == 2
    assert all(r["advisory_only"] is True for r in recs_page["recommendations"])

    # Readings offset pagination
    r_all = client.get("/api/readings", params={"limit": 4, "offset": 0}).json()["readings"]
    r_off = client.get("/api/readings", params={"limit": 2, "offset": 2}).json()["readings"]
    assert [r["id"] for r in r_off] == [r["id"] for r in r_all[2:4]]

    # Sensors & wards pagination
    sensors_page = client.get("/api/sensors", params={"limit": 4, "offset": 2}).json()
    assert len(sensors_page["nodes"]) == 4
    wards_page = client.get("/api/wards", params={"limit": 2, "offset": 1}).json()
    assert len(wards_page["wards"]) == 2


def test_incident_state_transitions_and_ward_scope_guards(test_settings: Settings) -> None:
    app = create_app(test_settings)
    with TestClient(app) as tc:
        admin_h = _login(tc, "AS-ADM-001", test_settings.demo_admin_password)
        city_h = _login(tc, "city.eng@aquasentinel.demo", test_settings.demo_city_password)
        ward_h = _login(tc, "ward.eng@aquasentinel.demo", test_settings.demo_ward_password)

        # Unassigned ward engineer (created without ward) cannot access priorities
        unscoped = tc.post(
            "/api/auth/users",
            headers=admin_h,
            json={
                "employee_id": "AS-WRD-999",
                "email": "unscoped.ward@aquasentinel.test",
                "full_name": "Unscoped Ward Engineer",
                "role": "ward_engineer",
                "password": "StrongPassword!9",
            },
        )
        assert unscoped.status_code == 201
        unscoped_h = _login(tc, "AS-WRD-999", "StrongPassword!9")
        assert tc.get("/api/priorities", headers=unscoped_h).status_code == 403
        assert tc.get("/api/incidents", headers=unscoped_h).status_code == 403
        assert tc.get("/api/recommendations", headers=unscoped_h).status_code == 403

        # Scoped ward engineer cannot override ward_id filter on /api/priorities
        assert (
            tc.get("/api/priorities", headers=ward_h, params={"ward_id": "ward-01"}).status_code
            == 403
        )

        # Approve missing incident -> 404
        assert tc.post("/api/incidents/inc-missing/approve", headers=city_h).status_code == 404

        # Approve -> investigating -> resolve -> subsequent reopen/approve blocked with 409
        approved = tc.post("/api/incidents/inc-2026-003/approve", headers=city_h)
        assert approved.status_code == 200
        assert approved.json()["incident"]["status"] == "investigating"

        resolved = tc.patch(
            "/api/incidents/inc-2026-003/repair-status",
            headers=city_h,
            json={"status": "resolved", "notes": "Clamp sealed and verified."},
        )
        assert resolved.status_code == 200
        assert resolved.json()["incident"]["status"] == "resolved"
        assert resolved.json()["incident"]["resolved_at"] is not None

        reapprove = tc.post("/api/incidents/inc-2026-003/approve", headers=city_h)
        assert reapprove.status_code == 409
        assert reapprove.json()["error"]["code"] == "INVALID_STATE_TRANSITION"

        reopen = tc.patch(
            "/api/incidents/inc-2026-003/repair-status",
            headers=city_h,
            json={"status": "in_progress", "notes": "Should not reopen resolved incident"},
        )
        assert reopen.status_code == 409
        assert reopen.json()["error"]["code"] == "INVALID_STATE_TRANSITION"


def test_sync_duplicate_events_invalid_requests_and_retry_isolation(client: TestClient) -> None:
    now = datetime.now(timezone.utc)
    now_str = _utc_str(now)

    # Empty client_id, blank event_id, negative sequence_no, naive timestamp -> 422
    assert (
        client.post("/api/sync", json={"client_id": "   ", "events": []}).status_code == 422
    )
    assert (
        client.post(
            "/api/sync",
            json={
                "client_id": "sync-qa",
                "events": [
                    {
                        "event_id": "  ",
                        "idempotency_key": "idem-blank",
                        "event_type": "sensor_reading",
                        "observed_at": now_str,
                        "sequence_no": 1,
                        "payload": {"node_id": "node-104", "flow_lps": 20.0, "pressure_bar": 2.5},
                    }
                ],
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/sync",
            json={
                "client_id": "sync-qa",
                "events": [
                    {
                        "event_id": "evt-neg-seq",
                        "idempotency_key": "idem-neg-seq",
                        "event_type": "sensor_reading",
                        "observed_at": now_str,
                        "sequence_no": -1,
                        "payload": {"node_id": "node-104", "flow_lps": 20.0, "pressure_bar": 2.5},
                    }
                ],
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/sync",
            json={
                "client_id": "sync-qa",
                "events": [
                    {
                        "event_id": "evt-naive-ts",
                        "idempotency_key": "idem-naive-ts",
                        "event_type": "sensor_reading",
                        "observed_at": "2026-12-12T10:00:00",
                        "sequence_no": 1,
                        "payload": {"node_id": "node-104", "flow_lps": 20.0, "pressure_bar": 2.5},
                    }
                ],
            },
        ).status_code
        == 422
    )

    # Duplicate exact event inside the SAME batch -> 1 accepted, 1 deduplicated
    valid_evt = {
        "event_id": "evt-same-batch-dup",
        "idempotency_key": "idem-same-batch-dup",
        "event_type": "sensor_reading",
        "observed_at": now_str,
        "sequence_no": 10,
        "payload": {
            "node_id": "node-104",
            "flow_lps": 41.2,
            "pressure_bar": 2.15,
            "status": "warning",
            "is_abnormal": True,
        },
    }
    dup_batch = client.post(
        "/api/sync",
        json={"client_id": "sync-qa", "events": [valid_evt, valid_evt]},
    )
    assert dup_batch.status_code == 200, dup_batch.text
    assert dup_batch.json()["accepted_count"] == 1
    assert dup_batch.json()["deduplicated_count"] == 1
    assert dup_batch.json()["rejected_count"] == 0

    readings_after = client.get("/api/readings", params={"node_id": "node-104", "limit": 200}).json()[
        "readings"
    ]
    assert sum(1 for r in readings_after if r["event_id"] == "evt-same-batch-dup") == 1

    # Mixed batch with duplicate invalid events, NaN values, invalid enum, and one valid sibling
    mixed = client.post(
        "/api/sync",
        json={
            "client_id": "sync-qa",
            "events": [
                {
                    "event_id": "evt-bad-dup",
                    "idempotency_key": "idem-bad-dup",
                    "event_type": "sensor_reading",
                    "observed_at": now_str,
                    "sequence_no": 1,
                    "payload": {"node_id": "node-104", "flow_lps": -5.0, "pressure_bar": 2.0},
                },
                {
                    "event_id": "evt-bad-dup",
                    "idempotency_key": "idem-bad-dup",
                    "event_type": "sensor_reading",
                    "observed_at": now_str,
                    "sequence_no": 2,
                    "payload": {"node_id": "node-104", "flow_lps": -5.0, "pressure_bar": 2.0},
                },
                {
                    "event_id": "evt-bad-bool-rank",
                    "idempotency_key": "idem-bad-bool-rank",
                    "event_type": "priority_update",
                    "observed_at": now_str,
                    "sequence_no": 3,
                    "payload": {
                        "incident_id": "inc-2026-002",
                        "priority_score": 90.0,
                        "priority_rank": 0,
                        "equity_breakdown": {},
                        "rationale": "Invalid rank 0",
                    },
                },
                {
                    "event_id": "evt-good-sibling",
                    "idempotency_key": "idem-good-sibling",
                    "event_type": "sensor_reading",
                    "observed_at": now_str,
                    "sequence_no": 4,
                    "payload": {
                        "node_id": "node-104",
                        "flow_lps": 39.0,
                        "pressure_bar": 2.4,
                        "status": "normal",
                        "is_abnormal": False,
                    },
                },
            ],
        },
    )
    assert mixed.status_code == 200, mixed.text
    mixed_body = mixed.json()
    assert mixed_body["status"] == "partial"
    assert mixed_body["accepted_count"] == 1
    assert mixed_body["rejected_count"] == 3
    assert all(e["code"] == "EVENT_REJECTED" for e in mixed_body["errors"])

    # Previously rejected event_id/idempotency_key can be corrected and retried cleanly
    retry = client.post(
        "/api/sync",
        json={
            "client_id": "sync-qa",
            "events": [
                {
                    "event_id": "evt-bad-dup",
                    "idempotency_key": "idem-bad-dup",
                    "event_type": "sensor_reading",
                    "observed_at": now_str,
                    "sequence_no": 5,
                    "payload": {
                        "node_id": "node-104",
                        "flow_lps": 35.0,
                        "pressure_bar": 2.8,
                        "status": "normal",
                        "is_abnormal": False,
                    },
                }
            ],
        },
    )
    assert retry.status_code == 200, retry.text
    assert retry.json()["status"] == "synced"
    assert retry.json()["accepted_count"] == 1
    assert retry.json()["rejected_count"] == 0

    # Sync status pagination parameters work cleanly
    diag = client.get(
        "/api/sync/status",
        params={"batches_limit": 2, "batches_offset": 0, "outbox_limit": 5, "outbox_offset": 0},
    )
    assert diag.status_code == 200
    assert len(diag.json()["recent_batches"]) <= 2
