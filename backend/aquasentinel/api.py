"""FastAPI application exposing AquaSentinel simulation, detection, prioritization, and benchmarks."""

from __future__ import annotations

from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from . import SYNTHETIC_DATA_DISCLAIMER
from .benchmark import compare_strategies
from .detection import analyze_simulation
from .models import (
    BenchmarkRequest,
    BenchmarkResult,
    DetectionRequest,
    DetectionResult,
    NetworkTopology,
    PrioritizationRequest,
    PrioritizationResult,
    RankedIncident,
    ScenarioName,
    SimulationRequest,
    SimulationResult,
)
from .prioritization import prioritize_incidents
from .simulation import build_network_topology, run_simulation

app = FastAPI(
    title="AquaSentinel Water Infrastructure Intelligence API",
    version="1.0.0",
    description=(
        "Virtual water distribution network simulation, explainable leak detection, "
        "equity-aware prioritization, and dispatch benchmarking. "
        f"{SYNTHETIC_DATA_DISCLAIMER}"
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "aquasentinel-intelligence",
        "version": "1.0.0",
        "synthetic_data_disclaimer": SYNTHETIC_DATA_DISCLAIMER,
    }


@app.get("/api/v1/simulation/topology", response_model=NetworkTopology)
def get_topology(
    node_count: int = Query(default=45, ge=10, le=60),
    seed: int = Query(default=42, ge=0),
) -> NetworkTopology:
    return build_network_topology(node_count=node_count, seed=seed)


@app.post("/api/v1/simulation/run", response_model=SimulationResult)
def post_run_simulation(request: SimulationRequest) -> SimulationResult:
    return run_simulation(request)


@app.post("/api/v1/detection/analyze", response_model=DetectionResult)
def post_analyze_detection(request: DetectionRequest) -> DetectionResult:
    if request.simulation_result is not None:
        sim = request.simulation_result
    elif request.simulation_params is not None:
        sim = run_simulation(request.simulation_params)
    else:
        sim = run_simulation(SimulationRequest())
    return analyze_simulation(sim)


@app.post("/api/v1/prioritization/rank", response_model=PrioritizationResult)
def post_prioritize(request: PrioritizationRequest) -> PrioritizationResult:
    return prioritize_incidents(
        alerts=request.alerts,
        topology=request.topology,
        weights=request.weights,
    )


@app.post("/api/v1/benchmarks/compare", response_model=BenchmarkResult)
def post_benchmark(request: BenchmarkRequest) -> BenchmarkResult:
    if request.ranked_incidents is not None:
        return compare_strategies(
            ranked_incidents=request.ranked_incidents,
            crew_count=request.crew_count,
            repair_hours_per_incident=request.repair_hours_per_incident,
        )

    sim_req = request.simulation_params or SimulationRequest()
    sim = run_simulation(sim_req)
    det = analyze_simulation(sim)
    prio = prioritize_incidents(det.alerts, sim.topology)
    step_map = {a.incident_id: a.detected_at_step for a in det.alerts}
    return compare_strategies(
        ranked_incidents=prio.ranked_incidents,
        detection_step_map=step_map,
        timestep_minutes=sim.metadata.timestep_minutes,
        crew_count=request.crew_count,
        repair_hours_per_incident=request.repair_hours_per_incident,
    )


@app.get("/api/v1/pipeline/demo")
def get_demo_pipeline(
    seed: int = Query(default=42, ge=0),
    node_count: int = Query(default=45, ge=10, le=60),
    scenario: ScenarioName = Query(default="multi_ward_crisis"),
    crew_count: int = Query(default=1, ge=1, le=5),
) -> dict:
    """Single-call demo payload for Suchin's dashboard and live UI previews."""
    try:
        sim = run_simulation(
            SimulationRequest(seed=seed, node_count=node_count, scenario=scenario)
        )
        detection = analyze_simulation(sim)
        prioritization = prioritize_incidents(detection.alerts, sim.topology)
        step_map = {a.incident_id: a.detected_at_step for a in detection.alerts}
        benchmarks = compare_strategies(
            ranked_incidents=prioritization.ranked_incidents,
            detection_step_map=step_map,
            timestep_minutes=sim.metadata.timestep_minutes,
            crew_count=crew_count,
        )
        return {
            "metadata": sim.metadata.model_dump(),
            "topology": sim.topology.model_dump(),
            "injected_events": sim.injected_events,
            "latest_reading": sim.readings[-1].model_dump() if sim.readings else None,
            "reading_count": len(sim.readings),
            "detection": detection.model_dump(),
            "prioritization": prioritization.model_dump(),
            "benchmarks": benchmarks.model_dump(),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


def _scaled_scores_and_ranks(
    ranked_incidents: list[RankedIncident],
    metric_by_id: dict[str, float],
) -> tuple[dict[str, float], dict[str, int]]:
    """Scale each incident's comparison metric to [1.0, 100.0] and assign 1-based ranks."""
    max_val = max(metric_by_id.values(), default=1.0)
    denom = max(1e-6, max_val)
    scores = {
        inc.incident_id: round(
            min(100.0, max(1.0, (metric_by_id[inc.incident_id] / denom) * 100.0)),
            1,
        )
        for inc in ranked_incidents
    }
    ranks = {
        inc.incident_id: r_idx
        for r_idx, inc in enumerate(
            sorted(
                ranked_incidents,
                key=lambda item: (-metric_by_id[item.incident_id], item.rank),
            ),
            start=1,
        )
    }
    return scores, ranks


@app.get("/snapshot")
@app.get("/api/v1/snapshot")
def get_adapter_snapshot(
    seed: int = Query(default=42, ge=0),
    node_count: int = Query(default=15, ge=10, le=60),
    scenario: ScenarioName = Query(default="multi_ward_crisis"),
) -> dict:
    """Adapter snapshot matching Suchin's backend/app/adapters/srujan_adapter.py schema."""
    sim = run_simulation(
        SimulationRequest(seed=seed, node_count=node_count, duration_hours=12, scenario=scenario)
    )
    det = analyze_simulation(sim)
    prio = prioritize_incidents(det.alerts, sim.topology)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")

    # Map synthetic local coordinates (x, y) to abstract bounded demo map coordinates
    def _to_lat_lng(x: float, y: float) -> tuple[float, float]:
        return round(12.94 + (1000.0 - y) * 0.000055, 5), round(77.58 + x * 0.000055, 5)

    def _norm_ward_id(raw_ward_id: str) -> str:
        if not raw_ward_id or raw_ward_id == "SYSTEM":
            return "ward-01"
        if raw_ward_id.startswith("WARD_"):
            suffix = raw_ward_id.split("_", 1)[1]
            if suffix.isdigit():
                return f"ward-{int(suffix):02d}"
        return raw_ward_id.lower().replace("_", "-")

    node_type_map = {"junction": "sensor", "tank": "reservoir"}

    wards_out = []
    for idx, wd in enumerate(sim.topology.wards, start=1):
        ward_nodes = [n for n in sim.topology.nodes if n.ward_id == wd.ward_id]
        if ward_nodes:
            lats, lngs = zip(*[_to_lat_lng(n.x, n.y) for n in ward_nodes])
            c_lat = round(sum(lats) / len(lats), 5)
            c_lng = round(sum(lngs) / len(lngs), 5)
        else:
            c_lat, c_lng = 12.97, 77.61
        wards_out.append(
            {
                "id": _norm_ward_id(wd.ward_id),
                "code": f"W-0{idx}",
                "name": wd.name,
                "population": wd.estimated_population,
                "vulnerability_index": wd.vulnerability_index,
                "critical_facilities_count": wd.hospitals + wd.schools,
                "centroid_lat": c_lat,
                "centroid_lng": c_lng,
                "boundary_geojson": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [c_lng - 0.01, c_lat - 0.008],
                            [c_lng + 0.01, c_lat - 0.008],
                            [c_lng + 0.01, c_lat + 0.008],
                            [c_lng - 0.01, c_lat + 0.008],
                            [c_lng - 0.01, c_lat - 0.008],
                        ]
                    ],
                },
            }
        )

    nodes_out = []
    for n in sim.topology.nodes:
        lat, lng = _to_lat_lng(n.x, n.y)
        n_type = node_type_map.get(n.node_type, n.node_type)
        norm_ward = _norm_ward_id(n.ward_id)
        nodes_out.append(
            {
                "id": n.node_id,
                "name": f"{n.node_id} ({norm_ward})",
                "node_type": n_type,
                "ward_id": norm_ward,
                "lat": lat,
                "lng": lng,
                "elevation_m": n.elevation_m,
                "sensor_status": "online" if n.sensor_health >= 0.85 else "degraded",
                "last_seen_at": now_iso,
            }
        )

    flagged_pipes = {a.pipe_id for a in det.alerts}
    edges_out = [
        {
            "id": p.pipe_id,
            "from_node_id": p.start_node,
            "to_node_id": p.end_node,
            "diameter_mm": int(p.diameter_mm),
            "material": p.material.lower().replace(" ", "_"),
            "length_m": p.length_m,
            "status": "suspected_leak" if p.pipe_id in flagged_pipes else "normal",
        }
        for p in sim.topology.pipes
    ]

    # Sample latest 6 timesteps for concise dashboard hydration
    sample_readings = sim.readings[-6:]
    flagged_nodes = {a.target_id: a for a in det.alerts}
    readings_out = []
    seq = 1
    for r in sample_readings:
        obs_iso = r.timestamp.replace("Z", ".000Z")
        for nid, nr in r.nodes.items():
            p_bar = round(max(0.1, nr.observed_pressure_m * 0.0980665), 2)
            alert = flagged_nodes.get(nid)
            is_abn = alert is not None and r.step_index >= alert.detected_at_step
            readings_out.append(
                {
                    "event_id": f"srujan-rd-{nid}-{r.step_index:03d}",
                    "node_id": nid,
                    "flow_lps": round(nr.observed_demand_lps, 2),
                    "pressure_bar": p_bar,
                    "status": "critical" if (is_abn and alert.status == "confirmed") else ("warning" if is_abn else "normal"),
                    "is_abnormal": is_abn,
                    "anomaly_reason": alert.reason if is_abn else None,
                    "observed_at": obs_iso,
                    "sequence_no": seq,
                    "ingested_at": obs_iso,
                    "data_source": "srujan_engine",
                }
            )
            seq += 1

    incidents_out = []
    history_out = []
    priorities_out = []
    recommendations_out = []
    alert_map = {a.incident_id: a for a in det.alerts}
    flow_loss_scores, flow_loss_ranks = _scaled_scores_and_ranks(
        prio.ranked_incidents,
        {inc.incident_id: inc.estimated_loss_lps for inc in prio.ranked_incidents},
    )
    severity_scores, severity_ranks = _scaled_scores_and_ranks(
        prio.ranked_incidents,
        {
            inc.incident_id: abs(alert_map[inc.incident_id].pressure_residual_m)
            for inc in prio.ranked_incidents
        },
    )

    for inc in prio.ranked_incidents:
        alert = alert_map[inc.incident_id]
        started_iso = alert.detected_at_timestamp.replace("Z", ".000Z")
        norm_ward = _norm_ward_id(inc.ward_id)
        sev = "critical" if inc.impact_context.hospitals_affected > 0 else ("high" if inc.status == "confirmed" else "medium")
        incidents_out.append(
            {
                "id": inc.incident_id,
                "external_id": inc.incident_id,
                "node_id": inc.target_id,
                "edge_id": inc.pipe_id,
                "ward_id": norm_ward,
                "title": f"{'Confirmed' if inc.status == 'confirmed' else 'Suspected'} Leak — {inc.target_id} ({inc.pipe_id})",
                "severity": sev,
                "status": "active",
                "leak_likelihood": alert.leak_likelihood,
                "estimated_loss_lph": round(inc.estimated_loss_lps * 3600.0, 1),
                "human_impact_score": round(inc.normalized_factors.I * 100.0, 1),
                "affected_population": inc.impact_context.estimated_people_served,
                "started_at": started_iso,
                "updated_at": now_iso,
                "resolved_at": None,
                "data_source": "srujan_engine",
            }
        )
        history_out.append(
            {
                "incident_id": inc.incident_id,
                "event_type": "detected",
                "status": "active",
                "severity": sev,
                "notes": inc.detection_reason,
                "observed_at": started_iso,
                "actor": "aquasentinel_detection_engine",
                "source": "srujan_engine",
            }
        )
        priorities_out.append(
            {
                "incident_id": inc.incident_id,
                "priority_score": inc.priority_score,
                "priority_rank": inc.rank,
                "scoring_model": "aquasentinel-equity-v1",
                "equity_breakdown": {
                    "vulnerable_population_score": inc.score_breakdown.I_contribution,
                    "critical_facilities_score": inc.score_breakdown.R_contribution,
                    "water_scarcity_exposure": inc.score_breakdown.D_contribution,
                    "hydraulic_loss_severity": inc.score_breakdown.W_contribution,
                },
                "rationale": inc.priority_explanation,
                "comparison_methods": [
                    {
                        "method": "equity_weighted",
                        "label": "AquaSentinel Equity Model",
                        "score": inc.priority_score,
                        "rank": inc.rank,
                    },
                    {
                        "method": "flow_loss_only",
                        "label": "Volume Loss Only",
                        "score": flow_loss_scores[inc.incident_id],
                        "rank": flow_loss_ranks[inc.incident_id],
                    },
                    {
                        "method": "severity_only",
                        "label": "Hydraulic Severity Only",
                        "score": severity_scores[inc.incident_id],
                        "rank": severity_ranks[inc.incident_id],
                    },
                ],
                "computed_at": now_iso,
                "data_source": "srujan_engine",
            }
        )
        team_id = "team-bravo" if norm_ward == "ward-02" else f"team-{norm_ward}"
        team_name = (
            "Crew Bravo (Ward 2)"
            if norm_ward == "ward-02"
            else f"{norm_ward} Rapid Response Unit"
        )
        recommendations_out.append(
            {
                "id": f"rec-{inc.rank:03d}",
                "incident_id": inc.incident_id,
                "team_id": team_id,
                "team_name": team_name,
                "specialty": "critical_feeder_isolation" if inc.impact_context.hospitals_affected else "main_repair",
                "availability_status": "available",
                "skill_match_score": 0.95,
                "distance_km": round(1.5 + inc.rank * 0.7, 1),
                "estimated_eta_min": 12 + inc.rank * 6,
                "rationale": inc.recommended_action,
                "advisory_only": True,
                "created_at": now_iso,
                "data_source": "srujan_engine",
            }
        )

    return {
        "wards": wards_out,
        "nodes": nodes_out,
        "edges": edges_out,
        "readings": readings_out,
        "incidents": incidents_out,
        "incident_history": history_out,
        "priorities": priorities_out,
        "recommendations": recommendations_out,
    }
