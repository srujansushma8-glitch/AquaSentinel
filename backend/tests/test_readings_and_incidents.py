"""Tests for sensor readings ordering, incident list/detail, and error envelope."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_readings_chronological_ordering_and_abnormal_filter(client: TestClient) -> None:
    res = client.get("/api/readings", params={"limit": 50})
    assert res.status_code == 200
    readings = res.json()["readings"]
    assert len(readings) == 50

    # Verify newest-first ordering by (observed_at, sequence_no)
    keys = [(r["observed_at"], r["sequence_no"]) for r in readings]
    assert keys == sorted(keys, reverse=True)

    abnormal_res = client.get("/api/readings", params={"abnormal_only": True})
    assert abnormal_res.status_code == 200
    abnormal = abnormal_res.json()["readings"]
    assert len(abnormal) > 0
    assert all(r["is_abnormal"] is True for r in abnormal)


def test_readings_rejects_naive_since_timestamp(client: TestClient) -> None:
    res = client.get("/api/readings", params={"since": "2026-12-12T10:00:00"})
    assert res.status_code == 422
    err = res.json()["error"]
    assert err["code"] == "VALIDATION_ERROR"
    assert err["request_id"].startswith("req_")


def test_incidents_list_and_detail_not_found(client: TestClient) -> None:
    list_res = client.get("/api/incidents")
    assert list_res.status_code == 200
    body = list_res.json()
    assert body["count"] == 4
    assert body["critical_count"] == 2
    assert body["total_estimated_loss_lph"] > 0

    ranks = [i["priority_rank"] for i in body["incidents"]]
    assert ranks == sorted(ranks)

    detail_res = client.get("/api/incidents/inc-2026-002")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["incident"]["id"] == "inc-2026-002"
    assert detail["priority"]["priority_rank"] == 1
    assert len(detail["recommendations"]) >= 1
    assert len(detail["history"]) >= 2

    missing = client.get("/api/incidents/inc-does-not-exist")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "NOT_FOUND"
