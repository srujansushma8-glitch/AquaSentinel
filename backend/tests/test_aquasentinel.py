"""Comprehensive tests for AquaSentinel simulation, detection, prioritization, benchmarking, and API."""

from __future__ import annotations

from fastapi.testclient import TestClient
import pytest

from aquasentinel.api import app
from aquasentinel.benchmark import compare_strategies
from aquasentinel.detection import analyze_simulation
from aquasentinel.models import PriorityWeights, SimulationRequest
from aquasentinel.prioritization import prioritize_incidents
from aquasentinel.simulation import build_network_topology, run_simulation


def test_topology_scales_from_12_to_45_nodes_across_3_wards() -> None:
    topo_small = build_network_topology(node_count=12, seed=7)
    topo_full = build_network_topology(node_count=45, seed=7)

    assert len(topo_small.wards) == 3
    assert len(topo_full.wards) == 3

    small_junctions = [n for n in topo_small.nodes if n.node_type == "junction"]
    full_junctions = [n for n in topo_full.nodes if n.node_type == "junction"]
    assert len(small_junctions) == 12
    assert len(full_junctions) == 45

    materials = {p.material for p in topo_full.pipes}
    assert {"Cast Iron", "Ductile Iron", "HDPE", "PVC"}.issubset(materials)
    assert all(p.age_years > 0 for p in topo_full.pipes)


def test_simulation_is_reproducible_by_seed() -> None:
    req_a = SimulationRequest(seed=101, node_count=12, duration_hours=6, scenario="single_leak")
    req_b = SimulationRequest(seed=101, node_count=12, duration_hours=6, scenario="single_leak")
    req_c = SimulationRequest(seed=202, node_count=12, duration_hours=6, scenario="single_leak")

    res_a = run_simulation(req_a)
    res_b = run_simulation(req_b)
    res_c = run_simulation(req_c)

    assert res_a.readings == res_b.readings
    assert res_a.readings != res_c.readings
    assert "Bengaluru" in res_a.metadata.synthetic_data_disclaimer
    assert "does not represent" in res_a.metadata.synthetic_data_disclaimer


def test_detection_filters_valve_and_demand_shifts_and_flags_leaks() -> None:
    # Baseline should stay clean
    sim_base = run_simulation(
        SimulationRequest(seed=42, node_count=15, duration_hours=12, scenario="baseline")
    )
    det_base = analyze_simulation(sim_base)
    assert det_base.summary.confirmed_incidents == 0

    # Valve operation + demand shift should be filtered out cleanly
    sim_ops = run_simulation(
        SimulationRequest(
            seed=42,
            node_count=15,
            duration_hours=18,
            scenario="valve_and_demand_shift",
        )
    )
    det_ops = analyze_simulation(sim_ops)
    assert det_ops.summary.filtered_operational_events >= 2
    assert det_ops.summary.confirmed_incidents == 0

    # Multi-ward crisis on 45 nodes should detect leaks with explainable reasons
    sim_crisis = run_simulation(
        SimulationRequest(seed=42, node_count=45, duration_hours=24, scenario="multi_ward_crisis")
    )
    det_crisis = analyze_simulation(sim_crisis)
    assert det_crisis.summary.total_alerts >= 2
    assert det_crisis.summary.confirmed_incidents >= 1
    assert det_crisis.summary.filtered_operational_events >= 2
    for alert in det_crisis.alerts:
        assert alert.reason
        assert 0.0 <= alert.leak_likelihood <= 1.0
        assert 0.0 <= alert.sensor_confidence <= 1.0


def test_prioritization_formula_and_equity_ranking() -> None:
    sim = run_simulation(
        SimulationRequest(seed=42, node_count=45, duration_hours=24, scenario="multi_ward_crisis")
    )
    det = analyze_simulation(sim)
    prio = prioritize_incidents(det.alerts, sim.topology)

    assert len(prio.ranked_incidents) == len(det.alerts)
    top = prio.ranked_incidents[0]
    assert top.impact_context.hospitals_affected >= 1
    assert top.ward_id == "WARD_2"

    # Verify exact Score = 100 * (0.35R + 0.35I + 0.20W + 0.10D)
    for inc in prio.ranked_incidents:
        f = inc.normalized_factors
        expected_score = round(100.0 * (0.35 * f.R + 0.35 * f.I + 0.20 * f.W + 0.10 * f.D), 2)
        assert abs(inc.priority_score - expected_score) <= 0.15
        assert inc.priority_explanation
        assert inc.recommended_action

    # Custom weights validation
    with pytest.raises(ValueError):
        PriorityWeights(reliability=0.5, human_impact=0.5, water_loss=0.2, duration=0.1)


def test_benchmark_engine_shows_equity_gain_over_fifo() -> None:
    sim = run_simulation(
        SimulationRequest(seed=42, node_count=45, duration_hours=24, scenario="multi_ward_crisis")
    )
    det = analyze_simulation(sim)
    prio = prioritize_incidents(det.alerts, sim.topology)
    step_map = {a.incident_id: a.detected_at_step for a in det.alerts}

    bench = compare_strategies(
        ranked_incidents=prio.ranked_incidents,
        detection_step_map=step_map,
        timestep_minutes=sim.metadata.timestep_minutes,
        crew_count=1,
        repair_hours_per_incident=3.0,
    )

    by_name = {s.strategy: s for s in bench.strategies}
    assert set(by_name.keys()) == {"FIFO", "Largest-Leak-First", "AquaSentinel"}
    assert (
        by_name["AquaSentinel"].hospital_exposure_minutes
        <= by_name["FIFO"].hospital_exposure_minutes
    )
    assert (
        by_name["AquaSentinel"].equity_weighted_impact_score
        >= by_name["FIFO"].equity_weighted_impact_score
    )
    assert bench.improvements_vs_fifo.hospital_exposure_reduction_pct >= 0.0


def test_fastapi_endpoints() -> None:
    client = TestClient(app)

    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    topo = client.get("/api/v1/simulation/topology?node_count=12&seed=42")
    assert topo.status_code == 200
    assert len(topo.json()["wards"]) == 3

    demo = client.get("/api/v1/pipeline/demo?seed=42&node_count=45&scenario=multi_ward_crisis")
    assert demo.status_code == 200
    payload = demo.json()
    assert payload["metadata"]["node_count"] == 45
    assert payload["detection"]["summary"]["total_alerts"] >= 2
    assert len(payload["prioritization"]["ranked_incidents"]) >= 2
    assert len(payload["benchmarks"]["strategies"]) == 3

    snap = client.get("/snapshot?seed=42&node_count=15")
    assert snap.status_code == 200
    snap_data = snap.json()
    for key in (
        "wards",
        "nodes",
        "edges",
        "readings",
        "incidents",
        "incident_history",
        "priorities",
        "recommendations",
    ):
        assert key in snap_data and len(snap_data[key]) > 0
