"""Tests for AquaSentinel password hashing, session lifecycle, RBAC, and cross-role isolation."""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.security import hash_password, verify_password
from app.main import create_app
from app.routers import auth as auth_router


@pytest.fixture(autouse=True)
def _clear_login_rate_limits() -> Iterator[None]:
    auth_router._reset_login_rate_limits()
    yield
    auth_router._reset_login_rate_limits()


def _login_headers(tc: TestClient, identifier: str, password: str, remember_me: bool = False) -> dict[str, str]:
    res = tc.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password, "remember_me": remember_me},
    )
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_pbkdf2_password_hashing() -> None:
    digest = hash_password("SecretPipe#2026")
    assert digest.startswith("pbkdf2_sha256$")
    assert "SecretPipe#2026" not in digest
    assert verify_password("SecretPipe#2026", digest) is True
    assert verify_password("WrongPassword", digest) is False


def test_unauthenticated_requests_rejected_and_registration_disabled(
    anon_client: TestClient,
) -> None:
    for path in (
        "/api/auth/me",
        "/api/wards",
        "/api/sensors",
        "/api/readings",
        "/api/incidents",
        "/api/priorities",
        "/api/recommendations",
        "/api/analytics",
        "/api/sync/status",
    ):
        res = anon_client.get(path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"

    # Public registration must remain disabled
    reg = anon_client.post("/api/auth/register", json={"email": "hacker@example.com"})
    assert reg.status_code == 403

    # Health and public landing preview stay reachable
    health = anon_client.get("/api/health")
    assert health.status_code == 200
    preview = anon_client.get("/api/public/network-preview")
    assert preview.status_code == 200
    preview_body = preview.json()
    assert preview_body["city"] == "Bengaluru, Karnataka, India"
    assert len(preview_body["nodes"]) == 12
    assert len(preview_body["edges"]) == 12
    assert all(len(e["corridor_path"]) >= 2 for e in preview_body["edges"])


def test_login_with_email_or_employee_id_and_logout_revokes_session(
    anon_client: TestClient,
    test_settings: Settings,
) -> None:
    # Bad password fails
    bad = anon_client.post(
        "/api/auth/login",
        json={"identifier": "AS-ADM-001", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    # Login by Employee ID
    res_emp = anon_client.post(
        "/api/auth/login",
        json={
            "identifier": "as-eng-010",
            "password": test_settings.demo_city_password,
            "remember_me": True,
        },
    )
    assert res_emp.status_code == 200
    body = res_emp.json()
    assert body["user"]["role"] == "city_engineer"
    assert body["redirect_to"] == "/dashboard"

    headers = {"Authorization": f"Bearer {body['access_token']}"}
    me = anon_client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["employee_id"] == "AS-ENG-010"

    # Logout revokes token in SQLite
    out = anon_client.post("/api/auth/logout", headers=headers)
    assert out.status_code == 200
    assert anon_client.get("/api/auth/me", headers=headers).status_code == 401


def test_rbac_ward_engineer_and_field_crew_isolation(
    test_settings: Settings,
) -> None:
    app = create_app(test_settings)
    with TestClient(app) as tc:
        admin_h = _login_headers(tc, "admin@aquasentinel.demo", test_settings.demo_admin_password)
        city_h = _login_headers(tc, "city.eng@aquasentinel.demo", test_settings.demo_city_password)
        ward_h = _login_headers(tc, "ward.eng@aquasentinel.demo", test_settings.demo_ward_password)
        crew_h = _login_headers(tc, "crew.bravo@aquasentinel.demo", test_settings.demo_crew_password)

        # 1. User management: Admin only
        assert tc.get("/api/auth/users", headers=admin_h).status_code == 200
        assert tc.get("/api/auth/users", headers=city_h).status_code == 403
        assert tc.get("/api/auth/users", headers=ward_h).status_code == 403
        assert tc.get("/api/auth/users", headers=crew_h).status_code == 403

        # 2. City Engineer sees all wards & can approve repairs
        city_wards = tc.get("/api/wards", headers=city_h)
        assert city_wards.status_code == 200
        assert len(city_wards.json()["wards"]) >= 4
        assert tc.post("/api/incidents/inc-2026-002/approve", headers=city_h).status_code == 200

        # 3. Ward Engineer (ward-02) is strictly scoped to ward-02
        ward_list = tc.get("/api/wards", headers=ward_h).json()["wards"]
        assert len(ward_list) == 1
        assert ward_list[0]["id"] == "ward-02"
        assert tc.get("/api/sensors?ward_id=ward-01", headers=ward_h).status_code == 403
        assert tc.get("/api/incidents/inc-2026-001", headers=ward_h).status_code == 403
        assert tc.get("/api/incidents/inc-2026-002", headers=ward_h).status_code == 200
        assert tc.post("/api/incidents/inc-2026-002/approve", headers=ward_h).status_code == 403

        # 4. Field Crew (team-bravo) sees only assigned incident (inc-2026-002) & can update status
        crew_incs = tc.get("/api/incidents", headers=crew_h).json()["incidents"]
        assert [i["id"] for i in crew_incs] == ["inc-2026-002"]
        assert tc.get("/api/incidents/inc-2026-001", headers=crew_h).status_code == 403
        assert tc.get("/api/priorities", headers=crew_h).status_code == 403
        assert tc.get("/api/analytics", headers=crew_h).status_code == 403

        upd_ok = tc.patch(
            "/api/incidents/inc-2026-002/repair-status",
            headers=crew_h,
            json={"status": "in_progress", "notes": "Crew Bravo isolating lateral valve."},
        )
        assert upd_ok.status_code == 200
        upd_forbidden = tc.patch(
            "/api/incidents/inc-2026-001/repair-status",
            headers=crew_h,
            json={"status": "in_progress"},
        )
        assert upd_forbidden.status_code == 403


def test_forgot_password_hides_reset_token_by_default(
    anon_client: TestClient,
) -> None:
    forgot = anon_client.post(
        "/api/auth/forgot-password",
        json={"identifier": "ward.eng@aquasentinel.demo"},
    )
    assert forgot.status_code == 200
    assert forgot.json()["simulated_reset_token"] is None


def test_forgot_and_reset_password_and_admin_user_provisioning(
    test_settings: Settings,
) -> None:
    exposed_settings = test_settings.model_copy(update={"expose_reset_token": True})
    app = create_app(exposed_settings)
    with TestClient(app) as tc:
        admin_h = _login_headers(tc, "AS-ADM-001", exposed_settings.demo_admin_password)

        # Admin provisions a new Ward 1 engineer
        created = tc.post(
            "/api/auth/users",
            headers=admin_h,
            json={
                "employee_id": "AS-WRD-001",
                "email": "ward1.eng@aquasentinel.demo",
                "full_name": "Ward 1 Engineer",
                "role": "ward_engineer",
                "password": "InitialPass!2026",
                "assigned_ward_id": "ward-01",
            },
        )
        assert created.status_code == 201

        # Forgot password issues simulated reset token in non-production
        forgot = tc.post(
            "/api/auth/forgot-password",
            json={"identifier": "ward1.eng@aquasentinel.demo"},
        )
        assert forgot.status_code == 200
        reset_token = forgot.json()["simulated_reset_token"]
        assert reset_token

        # Reset password
        rst = tc.post(
            "/api/auth/reset-password",
            json={"token": reset_token, "new_password": "UpdatedPass!2026"},
        )
        assert rst.status_code == 200

        # Old password rejected, new password succeeds
        old_login = tc.post(
            "/api/auth/login",
            json={"identifier": "AS-WRD-001", "password": "InitialPass!2026"},
        )
        assert old_login.status_code == 401
        new_h = _login_headers(tc, "AS-WRD-001", "UpdatedPass!2026")
        assert tc.get("/api/auth/me", headers=new_h).status_code == 200


def test_login_rate_limit_blocks_6th_attempt_for_5_minutes_per_identifier_and_ip(
    test_settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    clock = {"now": 1000.0}
    monkeypatch.setattr(auth_router.time, "monotonic", lambda: clock["now"])

    app = create_app(test_settings)
    with (
        TestClient(app, client=("198.51.100.10", 50000)) as tc_ip1,
        TestClient(app, client=("198.51.100.11", 50001)) as tc_ip2,
    ):
        for attempt in range(5):
            res = tc_ip1.post(
                "/api/auth/login",
                json={"identifier": "AS-ADM-001" if attempt % 2 == 0 else " as-adm-001 ", "password": "bad"},
            )
            assert res.status_code == 401, res.text

        blocked_bad = tc_ip1.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": "still-bad-password"},
        )
        assert blocked_bad.status_code == 429, blocked_bad.text
        err = blocked_bad.json()["error"]
        assert err["code"] == "TOO_MANY_REQUESTS"
        assert err["request_id"] == blocked_bad.headers["X-Request-ID"]
        assert "timestamp" in err
        assert err["details"]["retry_after_seconds"] == 300

        blocked_good = tc_ip1.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": test_settings.demo_admin_password},
        )
        assert blocked_good.status_code == 429, blocked_good.text

        # Same IP with a different identifier and same identifier from a different IP stay allowed
        other_user = tc_ip1.post(
            "/api/auth/login",
            json={"identifier": "AS-ENG-010", "password": test_settings.demo_city_password},
        )
        assert other_user.status_code == 200, other_user.text

        other_ip = tc_ip2.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": test_settings.demo_admin_password},
        )
        assert other_ip.status_code == 200, other_ip.text

        # Still blocked before 5 minutes elapse
        clock["now"] += 299.0
        still_blocked = tc_ip1.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": "bad"},
        )
        assert still_blocked.status_code == 429

        # Unblocked once 5 minutes have passed, and a good login clears failure history
        clock["now"] += 1.0
        unblocked = tc_ip1.post(
            "/api/auth/login",
            json={"identifier": "AS-ADM-001", "password": test_settings.demo_admin_password},
        )
        assert unblocked.status_code == 200, unblocked.text

        for _ in range(5):
            assert (
                tc_ip1.post(
                    "/api/auth/login",
                    json={"identifier": "AS-ADM-001", "password": "bad"},
                ).status_code
                == 401
            )
        assert (
            tc_ip1.post(
                "/api/auth/login",
                json={"identifier": "AS-ADM-001", "password": "bad"},
            ).status_code
            == 429
        )
