"""Tests for health, SQLite WAL mode, wards, sensors, and OpenAPI docs."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_reports_wal_and_seed_state(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"]["status"] == "connected"
    assert body["database"]["journal_mode"] == "wal"
    assert body["data_source"] == "mock_adapter"
    assert body["connectivity_mode"] == "online"
    assert body["pending_events"] == 0
    assert body["timestamp"].endswith("Z")
    assert "X-Request-ID" in res.headers


def test_wards_and_sensors_topology(client: TestClient) -> None:
    wards_res = client.get("/api/wards")
    assert wards_res.status_code == 200
    wards = wards_res.json()["wards"]
    assert len(wards) == 5
    assert all("boundary_geojson" in w for w in wards)

    sensors_res = client.get("/api/sensors")
    assert sensors_res.status_code == 200
    payload = sensors_res.json()
    assert payload["summary"]["total_nodes"] == 12
    assert payload["summary"]["suspected_leak_nodes"] >= 3
    assert len(payload["connections"]) == 12
    # Every online node should include its latest reading snapshot
    node_104 = next(n for n in payload["nodes"] if n["id"] == "node-104")
    assert node_104["has_active_leak"] is True
    assert node_104["latest_reading"]["is_abnormal"] is True


def test_sensors_ward_filter_and_openapi_docs(client: TestClient) -> None:
    filtered = client.get("/api/sensors", params={"ward_id": "ward-01"})
    assert filtered.status_code == 200
    nodes = filtered.json()["nodes"]
    assert len(nodes) == 3
    assert all(n["ward_id"] == "ward-01" for n in nodes)

    openapi = client.get("/openapi.json")
    assert openapi.status_code == 200
    paths = openapi.json()["paths"]
    for required_path in [
        "/api/health",
        "/api/public/network-preview",
        "/api/sensors",
        "/api/readings",
        "/api/incidents",
        "/api/incidents/{incident_id}",
        "/api/priorities",
        "/api/wards",
        "/api/analytics",
        "/api/recommendations",
        "/api/sync",
    ]:
        assert required_path in paths


def test_public_network_preview_returns_bengaluru_nodes_and_corridors(
    anon_client: TestClient,
) -> None:
    res = anon_client.get("/api/public/network-preview")
    assert res.status_code == 200
    body = res.json()
    assert body["city"] == "Bengaluru, Karnataka, India"
    assert "DEMO / SIMULATED" in body["disclaimer"]
    assert body["summary"]["total_nodes"] == 12
    assert body["summary"]["critical_nodes"] >= 2
    assert body["summary"]["watch_nodes"] >= 2
    assert body["summary"]["normal_nodes"] >= 5

    nodes_by_id = {n["id"]: n for n in body["nodes"]}
    # Critical node-104 (Indiranagar) and node-201 (Shivajinagar)
    n104 = nodes_by_id["node-104"]
    assert n104["risk_status"] == "critical"
    assert n104["priority_score"] == 91.2
    assert n104["pressure_variance_bar"] < 0
    assert n104["suspected_leak_alert"]
    assert n104["human_impact"]["affected_population"] == 14200

    # Watch node-301 (Koramangala)
    n301 = nodes_by_id["node-301"]
    assert n301["risk_status"] == "watch"
    assert 0 <= n301["priority_score"] <= 100

    # Normal node-103 (Indiranagar West)
    n103 = nodes_by_id["node-103"]
    assert n103["risk_status"] == "normal"
    assert n103["suspected_leak_alert"] is None

    # Every edge must have street-following coordinates
    assert all(len(e["corridor_path"]) > 2 for e in body["edges"])
