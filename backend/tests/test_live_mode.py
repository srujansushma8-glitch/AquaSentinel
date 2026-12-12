"""End-to-end live-mode integration tests seeding SQLite from the engine /snapshot endpoint."""

from __future__ import annotations

from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from aquasentinel.api import app as engine_app


def _login_headers(tc: TestClient, identifier: str, password: str) -> dict[str, str]:
    res = tc.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password, "remember_me": False},
    )
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_live_mode_snapshot_seed_and_ward02_rbac(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Seed SQLite via SrujanEngineAdapter -> /snapshot and verify 200 responses and ward-02 scoping."""
    engine_client = TestClient(engine_app)

    def _mock_httpx_get(url: str, timeout: float = 5.0) -> httpx.Response:
        assert url.endswith("/snapshot")
        snap_res = engine_client.get("/snapshot")
        return httpx.Response(
            status_code=snap_res.status_code,
            json=snap_res.json(),
            request=httpx.Request("GET", url),
        )

    monkeypatch.setattr(httpx, "get", _mock_httpx_get)

    live_settings = Settings(
        env="test",
        db_path=str(tmp_path / "live_snapshot.db"),
        data_source="srujan_engine",
        srujan_engine_url="http://srujan-engine.local",
        seed_on_startup=True,
    )
    app = create_app(live_settings)

    with TestClient(app) as tc:
        admin_h = _login_headers(tc, "AS-ADM-001", live_settings.demo_admin_password)
        ward_h = _login_headers(tc, "AS-WRD-002", live_settings.demo_ward_password)
        crew_h = _login_headers(tc, "AS-CRW-104", live_settings.demo_crew_password)

        # Admin / city-wide endpoints return 200 and live schema fields
        incidents_res = tc.get("/api/incidents", headers=admin_h)
        assert incidents_res.status_code == 200, incidents_res.text
        incidents_body = incidents_res.json()
        assert incidents_body["data_source"] == "srujan_engine"
        assert incidents_body["count"] > 0
        assert all(i["ward_id"].startswith("ward-") for i in incidents_body["incidents"])

        ward2_incidents = [i for i in incidents_body["incidents"] if i["ward_id"] == "ward-02"]
        assert ward2_incidents, "Expected at least one ward-02 incident from /snapshot"
        ward2_inc_id = ward2_incidents[0]["id"]

        detail_res = tc.get(f"/api/incidents/{ward2_inc_id}", headers=admin_h)
        assert detail_res.status_code == 200, detail_res.text
        detail_body = detail_res.json()
        assert detail_body["ward"]["id"] == "ward-02"
        assert any(r["team_id"] == "team-bravo" for r in detail_body["recommendations"])

        priorities_res = tc.get("/api/priorities", headers=admin_h)
        assert priorities_res.status_code == 200, priorities_res.text
        priorities_body = priorities_res.json()
        assert priorities_body["count"] > 0
        first_eb = priorities_body["priorities"][0]["equity_breakdown"]
        assert set(first_eb.keys()) == {
            "vulnerable_population_score",
            "critical_facilities_score",
            "water_scarcity_exposure",
            "hydraulic_loss_severity",
        }
        flow_ranks = []
        sev_ranks = []
        for prio_item in priorities_body["priorities"]:
            methods = {m["method"]: m for m in prio_item["comparison_methods"]}
            assert set(methods.keys()) == {"equity_weighted", "flow_loss_only", "severity_only"}
            assert methods["equity_weighted"]["score"] == prio_item["priority_score"]
            assert methods["equity_weighted"]["rank"] == prio_item["priority_rank"]
            for m in prio_item["comparison_methods"]:
                assert 0.0 < m["score"] <= 100.0
                assert 1 <= m["rank"] <= priorities_body["count"]
            flow_ranks.append(methods["flow_loss_only"]["rank"])
            sev_ranks.append(methods["severity_only"]["rank"])
        assert sorted(flow_ranks) == list(range(1, priorities_body["count"] + 1))
        assert sorted(sev_ranks) == list(range(1, priorities_body["count"] + 1))

        sensors_res = tc.get("/api/sensors", headers=admin_h)
        assert sensors_res.status_code == 200, sensors_res.text
        sensors_body = sensors_res.json()
        assert sensors_body["summary"]["total_nodes"] > 0
        assert all(
            n["node_type"] in {"junction", "reservoir", "pump", "valve", "sensor"}
            for n in sensors_body["nodes"]
        )

        # Ward Engineer (ward-02) sees their ward-02 incidents, detail, priorities, and sensors
        w_inc = tc.get("/api/incidents", headers=ward_h)
        assert w_inc.status_code == 200, w_inc.text
        assert w_inc.json()["count"] > 0
        assert all(i["ward_id"] == "ward-02" for i in w_inc.json()["incidents"])
        assert tc.get(f"/api/incidents/{ward2_inc_id}", headers=ward_h).status_code == 200

        w_prio = tc.get("/api/priorities", headers=ward_h)
        assert w_prio.status_code == 200, w_prio.text
        assert w_prio.json()["count"] > 0
        assert all(p["ward_id"] == "ward-02" for p in w_prio.json()["priorities"])

        w_sens = tc.get("/api/sensors", headers=ward_h)
        assert w_sens.status_code == 200, w_sens.text
        assert len(w_sens.json()["nodes"]) > 0
        assert all(n["ward_id"] == "ward-02" for n in w_sens.json()["nodes"])

        # Field Repair Crew (team-bravo / ward-02) sees assigned ward-02 incidents and sensors
        c_inc = tc.get("/api/incidents", headers=crew_h)
        assert c_inc.status_code == 200, c_inc.text
        assert c_inc.json()["count"] > 0
        assert all(i["ward_id"] == "ward-02" for i in c_inc.json()["incidents"])
        assert tc.get(f"/api/incidents/{ward2_inc_id}", headers=crew_h).status_code == 200

        c_sens = tc.get("/api/sensors", headers=crew_h)
        assert c_sens.status_code == 200, c_sens.text
        assert len(c_sens.json()["nodes"]) > 0
        assert all(n["ward_id"] == "ward-02" for n in c_sens.json()["nodes"])
