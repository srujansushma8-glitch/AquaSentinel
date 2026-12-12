"""End-to-end live-mode integration tests seeding SQLite from the engine /snapshot endpoint."""

from __future__ import annotations

from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
import aquasentinel.api as engine_api
from aquasentinel.api import app as engine_app
from aquasentinel.models import (
    AlertEvidence,
    DetectionResult,
    DetectionSummary,
    ImpactContext,
    LeakAlert,
    NetworkTopology,
    NodeInfo,
    NodeReading,
    NormalizedFactors,
    PipeInfo,
    PipeReading,
    PrioritizationResult,
    PriorityWeights,
    RankedIncident,
    ScoreBreakdown,
    SimulationMetadata,
    SimulationResult,
    TimestepReading,
    WardInfo,
)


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
        flow_scores = []
        sev_ranks = []
        sev_scores = []
        for prio_item in priorities_body["priorities"]:
            methods = {m["method"]: m for m in prio_item["comparison_methods"]}
            assert set(methods.keys()) == {"equity_weighted", "flow_loss_only", "severity_only"}
            assert methods["equity_weighted"]["score"] == prio_item["priority_score"]
            assert methods["equity_weighted"]["rank"] == prio_item["priority_rank"]
            for m in prio_item["comparison_methods"]:
                assert 0.0 < m["score"] <= 100.0
                assert 1 <= m["rank"] <= priorities_body["count"]
            flow_ranks.append(methods["flow_loss_only"]["rank"])
            flow_scores.append(methods["flow_loss_only"]["score"])
            sev_ranks.append(methods["severity_only"]["rank"])
            sev_scores.append(methods["severity_only"]["score"])
        assert sorted(flow_ranks) == list(range(1, priorities_body["count"] + 1))
        assert sorted(sev_ranks) == list(range(1, priorities_body["count"] + 1))
        assert max(flow_scores) == 100.0
        assert max(sev_scores) == 100.0
        sev_by_rank = sorted(
            (
                (m["severity_only"]["rank"], m["severity_only"]["score"])
                for m in (
                    {cm["method"]: cm for cm in item["comparison_methods"]}
                    for item in priorities_body["priorities"]
                )
            ),
            key=lambda pair: pair[0],
        )
        assert [score for _, score in sev_by_rank] == sorted(
            (score for _, score in sev_by_rank),
            reverse=True,
        )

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


def test_snapshot_severity_only_uses_pressure_residual_over_leak_likelihood(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify severity_only scales abs(pressure_residual_m) to 100 and ignores leak_likelihood order."""
    topology = NetworkTopology(
        wards=[
            WardInfo(
                ward_id="WARD_1",
                name="Ward 1",
                estimated_population=50000,
                hospitals=1,
                schools=2,
                junction_count=1,
                vulnerability_index=0.6,
            ),
            WardInfo(
                ward_id="WARD_2",
                name="Ward 2",
                estimated_population=65000,
                hospitals=1,
                schools=3,
                junction_count=1,
                vulnerability_index=0.8,
            ),
        ],
        nodes=[
            NodeInfo(
                node_id="J-1",
                node_type="junction",
                ward_id="WARD_1",
                x=100.0,
                y=100.0,
                elevation_m=900.0,
                base_demand_lps=4.0,
                estimated_people_served=12000,
                hospitals_served=1,
                schools_served=1,
                critical_facilities=[],
                sensor_health=0.95,
            ),
            NodeInfo(
                node_id="J-2",
                node_type="junction",
                ward_id="WARD_2",
                x=200.0,
                y=200.0,
                elevation_m=905.0,
                base_demand_lps=5.0,
                estimated_people_served=15000,
                hospitals_served=1,
                schools_served=1,
                critical_facilities=[],
                sensor_health=0.96,
            ),
        ],
        pipes=[
            PipeInfo(
                pipe_id="P-1",
                start_node="J-1",
                end_node="J-2",
                ward_id="WARD_1",
                length_m=150.0,
                diameter_mm=250.0,
                material="HDPE",
                age_years=10,
                roughness_hw=130.0,
            ),
        ],
        valves=[],
    )
    sim = SimulationResult(
        metadata=SimulationMetadata(
            seed=42,
            node_count=15,
            ward_count=2,
            duration_hours=12,
            timestep_minutes=15,
            total_steps=1,
            engine="synthetic",
            synthetic_data_disclaimer="synthetic",
        ),
        topology=topology,
        injected_events={},
        readings=[
            TimestepReading(
                timestamp="2026-01-01T00:00:00Z",
                step_index=0,
                nodes={
                    "J-1": NodeReading(
                        ward_id="WARD_1",
                        observed_pressure_m=30.0,
                        expected_pressure_m=31.5,
                        observed_demand_lps=4.0,
                        expected_demand_lps=4.0,
                        sensor_health=0.95,
                    ),
                    "J-2": NodeReading(
                        ward_id="WARD_2",
                        observed_pressure_m=24.0,
                        expected_pressure_m=30.0,
                        observed_demand_lps=5.0,
                        expected_demand_lps=5.0,
                        sensor_health=0.96,
                    ),
                },
                pipes={
                    "P-1": PipeReading(
                        ward_id="WARD_1",
                        observed_flow_lps=15.0,
                        expected_flow_lps=12.0,
                        velocity_mps=1.2,
                    ),
                },
            ),
        ],
    )
    ev = AlertEvidence(
        pressure_z_score=-3.0,
        flow_z_score=2.5,
        valve_correlated=False,
        demand_shift_correlated=False,
        neighbor_corroboration=0.5,
        sensor_health=0.95,
    )
    det = DetectionResult(
        summary=DetectionSummary(
            total_alerts=2,
            confirmed_incidents=2,
            suspected_leaks=0,
            filtered_operational_events=0,
        ),
        alerts=[
            LeakAlert(
                incident_id="INC-1",
                target_id="J-1",
                pipe_id="P-1",
                ward_id="WARD_1",
                status="confirmed",
                leak_likelihood=0.95,
                sensor_confidence=0.95,
                estimated_loss_lps=5.0,
                pressure_residual_m=-1.5,
                flow_residual_lps=3.0,
                persistence_steps=4,
                duration_minutes=60,
                detected_at_step=0,
                detected_at_timestamp="2026-01-01T00:00:00Z",
                reason="Minor drop, high confidence",
                evidence=ev,
            ),
            LeakAlert(
                incident_id="INC-2",
                target_id="J-2",
                pipe_id="P-1",
                ward_id="WARD_2",
                status="confirmed",
                leak_likelihood=0.72,
                sensor_confidence=0.96,
                estimated_loss_lps=10.0,
                pressure_residual_m=-6.0,
                flow_residual_lps=6.0,
                persistence_steps=4,
                duration_minutes=60,
                detected_at_step=0,
                detected_at_timestamp="2026-01-01T00:00:00Z",
                reason="Large drop, lower likelihood",
                evidence=ev,
            ),
        ],
        filtered_events=[],
    )
    prio = PrioritizationResult(
        weights_used=PriorityWeights(),
        ranked_incidents=[
            RankedIncident(
                rank=1,
                incident_id="INC-1",
                ward_id="WARD_1",
                target_id="J-1",
                pipe_id="P-1",
                status="confirmed",
                priority_score=84.0,
                estimated_loss_lps=5.0,
                duration_minutes=60,
                normalized_factors=NormalizedFactors(R=0.9, I=0.8, W=0.5, D=0.4),
                score_breakdown=ScoreBreakdown(
                    R_contribution=31.5,
                    I_contribution=28.0,
                    W_contribution=10.0,
                    D_contribution=4.0,
                ),
                impact_context=ImpactContext(
                    estimated_people_served=12000,
                    hospitals_affected=1,
                    schools_affected=1,
                    critical_facilities=[],
                    ward_vulnerability_index=0.6,
                ),
                recommended_action="Inspect J-1",
                priority_explanation="High equity weight",
                detection_reason="Minor drop",
            ),
            RankedIncident(
                rank=2,
                incident_id="INC-2",
                ward_id="WARD_2",
                target_id="J-2",
                pipe_id="P-1",
                status="confirmed",
                priority_score=76.0,
                estimated_loss_lps=10.0,
                duration_minutes=60,
                normalized_factors=NormalizedFactors(R=0.7, I=0.7, W=1.0, D=0.4),
                score_breakdown=ScoreBreakdown(
                    R_contribution=24.5,
                    I_contribution=24.5,
                    W_contribution=20.0,
                    D_contribution=4.0,
                ),
                impact_context=ImpactContext(
                    estimated_people_served=15000,
                    hospitals_affected=1,
                    schools_affected=1,
                    critical_facilities=[],
                    ward_vulnerability_index=0.8,
                ),
                recommended_action="Inspect J-2",
                priority_explanation="Larger physical drop",
                detection_reason="Large drop",
            ),
        ],
    )

    monkeypatch.setattr(engine_api, "run_simulation", lambda req: sim)
    monkeypatch.setattr(engine_api, "analyze_simulation", lambda s: det)
    monkeypatch.setattr(engine_api, "prioritize_incidents", lambda a, t: prio)

    res = TestClient(engine_app).get("/snapshot")
    assert res.status_code == 200, res.text
    by_id = {
        item["incident_id"]: {m["method"]: m for m in item["comparison_methods"]}
        for item in res.json()["priorities"]
    }
    assert by_id["INC-2"]["severity_only"]["score"] == 100.0
    assert by_id["INC-2"]["severity_only"]["rank"] == 1
    assert by_id["INC-1"]["severity_only"]["score"] == 25.0
    assert by_id["INC-1"]["severity_only"]["rank"] == 2
