"""Tests for analytics time-series, incident trends, benchmarks, and water-loss KPIs."""

from __future__ import annotations

from fastapi.testclient import TestClient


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
