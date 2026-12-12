"""Tests for Srujan priority passthrough integrity and advisory repair recommendations."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_priorities_preserve_srujan_scoring_and_comparisons(client: TestClient) -> None:
    res = client.get("/api/priorities")
    assert res.status_code == 200
    body = res.json()
    priorities = body["priorities"]
    assert len(priorities) == 4
    assert priorities[0]["incident_id"] == "inc-2026-002"
    assert priorities[0]["priority_rank"] == 1
    assert priorities[0]["priority_score"] == 95.8

    breakdown = priorities[0]["equity_breakdown"]
    assert set(breakdown.keys()) == {
        "vulnerable_population_score",
        "critical_facilities_score",
        "water_scarcity_exposure",
        "hydraulic_loss_severity",
    }
    methods = {m["method"] for m in priorities[0]["comparison_methods"]}
    assert {"equity_weighted", "flow_loss_only", "severity_only"}.issubset(methods)


def test_recommendations_always_marked_advisory_only(client: TestClient) -> None:
    res = client.get("/api/recommendations")
    assert res.status_code == 200
    body = res.json()
    assert "advisory" in body["advisory_notice"].lower()
    recs = body["recommendations"]
    assert len(recs) == 4
    assert all(r["advisory_only"] is True for r in recs)
    assert all(r["distance_km"] > 0 and 0 < r["skill_match_score"] <= 1.0 for r in recs)
