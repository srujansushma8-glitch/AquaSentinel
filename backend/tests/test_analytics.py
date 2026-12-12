"""Tests for analytics time-series, incident trends, benchmarks, and water-loss KPIs."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_analytics_windows_and_validation(client: TestClient) -> None:
    res = client.get("/api/analytics", params={"window": "24h"})
    assert res.status_code == 200
    body = res.json()
    assert body["window"] == "24h"
    assert len(body["flow_pressure_series"]) >= 4
    assert len(body["incident_trends"]) >= 3
    assert len(body["benchmarks"]) == 4
    assert body["water_loss_metrics"]["total_estimated_loss_lph"] > 0
    assert body["water_loss_metrics"]["projected_daily_loss_liters"] > 0

    invalid = client.get("/api/analytics", params={"window": "99y"})
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "VALIDATION_ERROR"


def test_ward_engineer_analytics_is_scoped_without_error(
    test_settings: Settings,
) -> None:
    app = create_app(test_settings)
    with TestClient(app) as tc:
        login = tc.post(
            "/api/auth/login",
            json={
                "identifier": "ward.eng@aquasentinel.demo",
                "password": test_settings.demo_ward_password,
            },
        )
        assert login.status_code == 200
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        res = tc.get("/api/analytics", params={"window": "24h"}, headers=headers)
        assert res.status_code == 200, res.text
        body = res.json()
        assert len(body["incident_trends"]) == 1
        assert body["water_loss_metrics"]["total_estimated_loss_lph"] > 0
