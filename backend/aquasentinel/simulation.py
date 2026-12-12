"""Virtual 3-ward water distribution network simulation powered by WNTR / EPANET."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import math
import numpy as np
import wntr

from . import SYNTHETIC_DATA_DISCLAIMER
from .models import (
    DemandShiftSpec,
    LeakEventSpec,
    NetworkTopology,
    NodeInfo,
    NodeReading,
    PipeInfo,
    PipeReading,
    SimulationMetadata,
    SimulationRequest,
    SimulationResult,
    TimestepReading,
    ValveEventSpec,
    ValveInfo,
    WardInfo,
)

WARD_DEFINITIONS = [
    {
        "ward_id": "WARD_1",
        "name": "North Civic Sector (Simulated)",
        "vulnerability_index": 0.58,
        "x_offset": 220.0,
        "y_offset": 120.0,
        "materials": [("Ductile Iron", 14, 24, 124.0), ("PVC", 6, 15, 140.0)],
    },
    {
        "ward_id": "WARD_2",
        "name": "Central Hospital & Transit Corridor (Simulated)",
        "vulnerability_index": 0.86,
        "x_offset": 220.0,
        "y_offset": 460.0,
        "materials": [("Cast Iron", 34, 52, 96.0), ("Ductile Iron", 18, 28, 118.0)],
    },
    {
        "ward_id": "WARD_3",
        "name": "South Residential & Industry Belt (Simulated)",
        "vulnerability_index": 0.68,
        "x_offset": 220.0,
        "y_offset": 800.0,
        "materials": [("HDPE", 4, 12, 145.0), ("Cast Iron", 28, 44, 102.0)],
    },
]


def _diurnal_multipliers(total_steps: int, timestep_minutes: int) -> list[float]:
    """Generate a smooth 24h municipal diurnal demand pattern."""
    factors: list[float] = []
    for step in range(total_steps):
        hour = ((step * timestep_minutes) / 60.0) % 24.0
        morning_peak = 0.42 * math.exp(-((hour - 8.0) ** 2) / 5.0)
        evening_peak = 0.36 * math.exp(-((hour - 19.5) ** 2) / 6.0)
        night_trough = -0.32 * math.exp(-((hour - 2.5) ** 2) / 5.5)
        factors.append(round(max(0.55, 0.92 + morning_peak + evening_peak + night_trough), 4))
    return factors


def build_network_topology(node_count: int = 45, seed: int = 42) -> NetworkTopology:
    """Construct a reproducible 3-ward virtual water distribution network (10–60 junctions)."""
    if node_count < 10 or node_count > 60:
        raise ValueError("node_count must be between 10 and 60.")

    rng = np.random.default_rng(seed)

    # Distribute junctions across 3 simulated wards
    base_per_ward = node_count // 3
    remainder = node_count % 3
    counts = [base_per_ward + (1 if i < remainder else 0) for i in range(3)]

    nodes: list[NodeInfo] = [
        NodeInfo(
            node_id="RES_PRIMARY",
            node_type="reservoir",
            ward_id="SYSTEM",
            x=40.0,
            y=460.0,
            elevation_m=66.0,
            base_demand_lps=0.0,
            estimated_people_served=0,
            hospitals_served=0,
            schools_served=0,
            critical_facilities=["Primary Source Reservoir (Simulated)"],
            sensor_health=0.99,
        ),
        NodeInfo(
            node_id="TANK_CENTRAL",
            node_type="tank",
            ward_id="SYSTEM",
            x=130.0,
            y=460.0,
            elevation_m=56.0,
            base_demand_lps=0.0,
            estimated_people_served=0,
            hospitals_served=0,
            schools_served=0,
            critical_facilities=["Central Balancing Tank (Simulated)"],
            sensor_health=0.99,
        ),
    ]
    pipes: list[PipeInfo] = [
        PipeInfo(
            pipe_id="P_SYS_TRUNK",
            start_node="RES_PRIMARY",
            end_node="TANK_CENTRAL",
            ward_id="SYSTEM",
            length_m=320.0,
            diameter_mm=600.0,
            material="Ductile Iron",
            age_years=14,
            roughness_hw=130.0,
        )
    ]
    valves: list[ValveInfo] = []
    wards: list[WardInfo] = []

    ward_entry_nodes: list[str] = []
    ward_junction_ids: list[list[str]] = []

    for w_idx, w_def in enumerate(WARD_DEFINITIONS):
        ward_id = w_def["ward_id"]
        j_count = counts[w_idx]
        cols = max(2, math.ceil(j_count / 3))
        j_ids: list[str] = []
        ward_pop = 0
        ward_hospitals = 0
        ward_schools = 0

        # Critical node index inside each ward (stable for 12-node and 45-node scales)
        hospital_local_idx = min(j_count - 1, max(1, j_count // 2))
        school_local_idx = min(j_count - 1, max(0, j_count // 3))

        for j in range(j_count):
            node_id = f"W{w_idx + 1}_J{j + 1:02d}"
            j_ids.append(node_id)
            row = j // cols
            col = j % cols
            x = w_def["x_offset"] + col * 140.0 + float(rng.uniform(-12.0, 12.0))
            y = w_def["y_offset"] + row * 85.0 + float(rng.uniform(-10.0, 10.0))
            elev = 24.0 + w_idx * 1.4 + float(rng.uniform(-1.5, 1.5))
            base_demand = float(rng.uniform(1.6, 3.2))

            hospitals = 0
            schools = 0
            facilities: list[str] = []
            people = int(rng.integers(1100, 2600))

            if ward_id == "WARD_2" and j == hospital_local_idx:
                hospitals = 1
                schools = 2
                people = int(rng.integers(4300, 5200))
                base_demand = 3.8
                facilities = [
                    "Metro General Hospital (Simulated)",
                    "Central Model School (Simulated)",
                    "Ward 2 Girls High School (Simulated)",
                ]
            elif ward_id == "WARD_1" and j == school_local_idx:
                schools = 1
                people = int(rng.integers(2400, 3200))
                facilities = ["North Civic Primary School (Simulated)"]
            elif ward_id == "WARD_3" and j == school_local_idx:
                schools = 1
                people = int(rng.integers(2000, 2900))
                facilities = ["South Polytechnic Campus (Simulated)"]

            ward_pop += people
            ward_hospitals += hospitals
            ward_schools += schools

            nodes.append(
                NodeInfo(
                    node_id=node_id,
                    node_type="junction",
                    ward_id=ward_id,
                    x=round(x, 1),
                    y=round(y, 1),
                    elevation_m=round(elev, 2),
                    base_demand_lps=round(base_demand, 2),
                    estimated_people_served=people,
                    hospitals_served=hospitals,
                    schools_served=schools,
                    critical_facilities=facilities,
                    sensor_health=round(float(rng.uniform(0.86, 0.99)), 3),
                )
            )

        ward_entry_nodes.append(j_ids[0])
        ward_junction_ids.append(j_ids)

        # Control valve feeding each ward from central balancing tank
        valve_id = f"V_W{w_idx + 1}_MAIN"
        valves.append(
            ValveInfo(
                valve_id=valve_id,
                start_node="TANK_CENTRAL",
                end_node=j_ids[0],
                ward_id=ward_id,
                diameter_mm=350.0,
                initial_status="OPEN",
            )
        )

        # Connect sequential spine + cross-loop edges within ward
        pipe_idx = 1
        mat_options = w_def["materials"]
        for i in range(j_count - 1):
            mat_name, age_lo, age_hi, hw_c = mat_options[i % len(mat_options)]
            pipes.append(
                PipeInfo(
                    pipe_id=f"P_W{w_idx + 1}_{pipe_idx:02d}",
                    start_node=j_ids[i],
                    end_node=j_ids[i + 1],
                    ward_id=ward_id,
                    length_m=round(float(rng.uniform(180.0, 340.0)), 1),
                    diameter_mm=250.0 if i < j_count // 2 else 200.0,
                    material=mat_name,
                    age_years=int(rng.integers(age_lo, age_hi + 1)),
                    roughness_hw=hw_c,
                )
            )
            pipe_idx += 1

        # Add loop closures for realistic hydraulic redundancy
        for i in range(0, j_count - cols):
            mat_name, age_lo, age_hi, hw_c = mat_options[(i + 1) % len(mat_options)]
            pipes.append(
                PipeInfo(
                    pipe_id=f"P_W{w_idx + 1}_{pipe_idx:02d}",
                    start_node=j_ids[i],
                    end_node=j_ids[i + cols],
                    ward_id=ward_id,
                    length_m=round(float(rng.uniform(160.0, 290.0)), 1),
                    diameter_mm=180.0,
                    material=mat_name,
                    age_years=int(rng.integers(age_lo, age_hi + 1)),
                    roughness_hw=hw_c,
                )
            )
            pipe_idx += 1

        wards.append(
            WardInfo(
                ward_id=ward_id,
                name=w_def["name"],
                estimated_population=ward_pop,
                hospitals=ward_hospitals,
                schools=ward_schools,
                junction_count=j_count,
                vulnerability_index=w_def["vulnerability_index"],
            )
        )

    # Inter-ward redundancy tie pipes
    tie_pairs = [
        (ward_junction_ids[0][-1], ward_junction_ids[1][1 % len(ward_junction_ids[1])], "WARD_2"),
        (ward_junction_ids[1][-1], ward_junction_ids[2][1 % len(ward_junction_ids[2])], "WARD_3"),
    ]
    for idx, (n_a, n_b, w_id) in enumerate(tie_pairs, start=1):
        pipes.append(
            PipeInfo(
                pipe_id=f"P_TIE_{idx:02d}",
                start_node=n_a,
                end_node=n_b,
                ward_id=w_id,
                length_m=280.0,
                diameter_mm=200.0,
                material="Ductile Iron",
                age_years=16,
                roughness_hw=122.0,
            )
        )

    return NetworkTopology(wards=wards, nodes=nodes, pipes=pipes, valves=valves)


def _resolve_scenario_events(
    req: SimulationRequest, topology: NetworkTopology, total_steps: int
) -> tuple[list[LeakEventSpec], list[ValveEventSpec], list[DemandShiftSpec]]:
    if req.scenario == "custom":
        return req.leak_events, req.valve_events, req.demand_shifts

    ward_nodes: dict[str, list[NodeInfo]] = {"WARD_1": [], "WARD_2": [], "WARD_3": []}
    for node in topology.nodes:
        if node.node_type == "junction" and node.ward_id in ward_nodes:
            ward_nodes[node.ward_id].append(node)

    w1_target = ward_nodes["WARD_1"][min(1, len(ward_nodes["WARD_1"]) - 1)].node_id
    w2_hosp = next(
        (n.node_id for n in ward_nodes["WARD_2"] if n.hospitals_served > 0),
        ward_nodes["WARD_2"][0].node_id,
    )
    w3_target = ward_nodes["WARD_3"][min(2, len(ward_nodes["WARD_3"]) - 1)].node_id

    if req.scenario == "baseline":
        return [], [], []

    if req.scenario == "single_leak":
        return (
            [
                LeakEventSpec(
                    target_node_id=w2_hosp,
                    start_step=min(18, total_steps - 10),
                    leak_area_m2=0.0014,
                )
            ],
            [
                ValveEventSpec(
                    valve_id="V_W1_MAIN",
                    start_step=min(42, total_steps - 8),
                    end_step=min(48, total_steps - 3),
                    status="THROTTLED",
                    setting_minor_loss=240.0,
                )
            ],
            [],
        )

    if req.scenario == "valve_and_demand_shift":
        return (
            [],
            [
                ValveEventSpec(
                    valve_id="V_W1_MAIN",
                    start_step=min(24, total_steps - 12),
                    end_step=min(32, total_steps - 4),
                    status="THROTTLED",
                    setting_minor_loss=260.0,
                )
            ],
            [
                DemandShiftSpec(
                    ward_id="WARD_3",
                    start_step=min(46, total_steps - 10),
                    end_step=min(56, total_steps - 2),
                    multiplier=1.55,
                    reason="Scheduled industrial & evening peak flush",
                )
            ],
        )

    # Default: "multi_ward_crisis" — showcases FIFO vs Largest-Leak-First vs AquaSentinel
    leaks = [
        # Arrives FIRST in FIFO, smaller residential node (no hospital/school)
        LeakEventSpec(
            target_node_id=w1_target,
            start_step=min(14, total_steps - 18),
            leak_area_m2=0.0010,
        ),
        # LARGEST water loss in Ward 3, arrives second
        LeakEventSpec(
            target_node_id=w3_target,
            start_step=min(20, total_steps - 14),
            leak_area_m2=0.0022,
        ),
        # HIGHEST human impact (hospital + 2 schools in Ward 2), arrives third
        LeakEventSpec(
            target_node_id=w2_hosp,
            start_step=min(26, total_steps - 10),
            leak_area_m2=0.0014,
        ),
    ]
    valves = [
        ValveEventSpec(
            valve_id="V_W1_MAIN",
            start_step=min(44, total_steps - 10),
            end_step=min(50, total_steps - 4),
            status="THROTTLED",
            setting_minor_loss=250.0,
        )
    ]
    demands = [
        DemandShiftSpec(
            ward_id="WARD_3",
            start_step=min(56, total_steps - 8),
            end_step=min(64, total_steps - 2),
            multiplier=1.50,
            reason="Scheduled evening industrial & storage fill shift",
        )
    ]
    return leaks, valves, demands


def _build_wntr_model(
    topology: NetworkTopology,
    duration_hours: int,
    timestep_minutes: int,
    leaks: list[LeakEventSpec],
    valve_events: list[ValveEventSpec],
    demand_shifts: list[DemandShiftSpec],
) -> wntr.network.WaterNetworkModel:
    wn = wntr.network.WaterNetworkModel()
    dt_sec = timestep_minutes * 60
    duration_sec = duration_hours * 3600
    total_steps = (duration_sec // dt_sec) + 1

    wn.options.time.duration = duration_sec
    wn.options.time.hydraulic_timestep = dt_sec
    wn.options.time.report_timestep = dt_sec
    wn.options.time.pattern_timestep = dt_sec
    wn.options.hydraulic.demand_model = "PDD"
    wn.options.hydraulic.required_pressure = 18.0
    wn.options.hydraulic.minimum_pressure = 0.0
    wn.options.hydraulic.pressure_exponent = 0.5

    base_diurnal = _diurnal_multipliers(total_steps + 2, timestep_minutes)
    wn.add_pattern("PAT_BASE", base_diurnal)

    # Create ward-specific demand patterns so scheduled shifts apply cleanly
    for ward_id in ("WARD_1", "WARD_2", "WARD_3"):
        ward_curve = list(base_diurnal)
        for ds in demand_shifts:
            if ds.ward_id == ward_id:
                for st in range(ds.start_step, min(len(ward_curve), ds.end_step + 1)):
                    ward_curve[st] = round(ward_curve[st] * ds.multiplier, 4)
        wn.add_pattern(f"PAT_{ward_id}", ward_curve)

    for node in topology.nodes:
        if node.node_type == "reservoir":
            wn.add_reservoir(
                node.node_id,
                base_head=node.elevation_m,
                coordinates=(node.x, node.y),
            )
        elif node.node_type == "tank":
            wn.add_tank(
                node.node_id,
                elevation=node.elevation_m - 6.0,
                init_level=6.0,
                min_level=1.0,
                max_level=12.0,
                diameter=22.0,
                coordinates=(node.x, node.y),
            )
        else:
            pat_name = f"PAT_{node.ward_id}" if demand_shifts else "PAT_BASE"
            wn.add_junction(
                node.node_id,
                base_demand=node.base_demand_lps * 0.001,
                demand_pattern=pat_name,
                elevation=node.elevation_m,
                coordinates=(node.x, node.y),
            )

    for pipe in topology.pipes:
        wn.add_pipe(
            pipe.pipe_id,
            pipe.start_node,
            pipe.end_node,
            length=pipe.length_m,
            diameter=pipe.diameter_mm * 0.001,
            roughness=pipe.roughness_hw,
            minor_loss=0.0,
            initial_status="OPEN",
        )

    for valve in topology.valves:
        wn.add_valve(
            valve.valve_id,
            valve.start_node,
            valve.end_node,
            diameter=valve.diameter_mm * 0.001,
            valve_type="TCV",
            minor_loss=0.0,
            initial_setting=0.0,
            initial_status="OPEN",
        )

    # Apply time-based valve controls
    for idx, ve in enumerate(valve_events):
        if ve.valve_id not in wn.valve_name_list:
            continue
        valve_obj = wn.get_link(ve.valve_id)
        start_sec = ve.start_step * dt_sec
        end_sec = ve.end_step * dt_sec

        if ve.status == "CLOSED":
            act_open = wntr.network.controls.ControlAction(valve_obj, "status", "Closed")
            act_close = wntr.network.controls.ControlAction(valve_obj, "status", "Open")
        else:
            act_open = wntr.network.controls.ControlAction(
                valve_obj, "setting", ve.setting_minor_loss
            )
            act_close = wntr.network.controls.ControlAction(valve_obj, "setting", 0.0)

        cond_start = wntr.network.controls.SimTimeCondition(wn, "=", start_sec)
        cond_end = wntr.network.controls.SimTimeCondition(wn, "=", end_sec)
        wn.add_control(
            f"CTRL_V_{idx}_START", wntr.network.controls.Control(cond_start, act_open)
        )
        wn.add_control(
            f"CTRL_V_{idx}_END", wntr.network.controls.Control(cond_end, act_close)
        )

    # Apply hydraulic leaks
    for lk in leaks:
        target_id = lk.target_node_id
        if not target_id or target_id not in wn.junction_name_list:
            continue
        junc = wn.get_node(target_id)
        start_sec = lk.start_step * dt_sec
        end_sec = lk.end_step * dt_sec if lk.end_step is not None else duration_sec
        junc.add_leak(
            wn,
            area=lk.leak_area_m2,
            discharge_coeff=lk.discharge_coeff,
            start_time=start_sec,
            end_time=end_sec,
        )

    return wn


def run_simulation(request: SimulationRequest | None = None) -> SimulationResult:
    """Run baseline (expected) and perturbed (observed) WNTR simulations with seeded sensor noise."""
    req = request or SimulationRequest()
    topology = build_network_topology(node_count=req.node_count, seed=req.seed)
    total_steps = (req.duration_hours * 60) // req.timestep_minutes + 1

    leaks, valves, demands = _resolve_scenario_events(req, topology, total_steps)

    wn_expected = _build_wntr_model(
        topology=topology,
        duration_hours=req.duration_hours,
        timestep_minutes=req.timestep_minutes,
        leaks=[],
        valve_events=[],
        demand_shifts=[],
    )
    wn_observed = _build_wntr_model(
        topology=topology,
        duration_hours=req.duration_hours,
        timestep_minutes=req.timestep_minutes,
        leaks=leaks,
        valve_events=valves,
        demand_shifts=demands,
    )

    sim_exp = wntr.sim.WNTRSimulator(wn_expected).run_sim()
    sim_obs = wntr.sim.WNTRSimulator(wn_observed).run_sim()

    exp_press = sim_exp.node["pressure"]
    obs_press = sim_obs.node["pressure"]
    exp_dem = sim_exp.node["demand"]
    obs_dem = sim_obs.node["demand"]
    exp_flow = sim_exp.link["flowrate"]
    obs_flow = sim_obs.link["flowrate"]
    obs_vel = sim_obs.link["velocity"]

    rng = np.random.default_rng(req.seed + 1009)
    start_dt = datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc)
    junctions = [n for n in topology.nodes if n.node_type == "junction"]

    readings: list[TimestepReading] = []
    time_index = list(obs_press.index)

    for step_idx, sim_t in enumerate(time_index):
        ts = (start_dt + timedelta(seconds=int(sim_t))).strftime("%Y-%m-%dT%H:%M:%SZ")
        node_map: dict[str, NodeReading] = {}
        pipe_map: dict[str, PipeReading] = {}

        for node in junctions:
            nid = node.node_id
            e_p = float(exp_press.loc[sim_t, nid])
            o_p_clean = float(obs_press.loc[sim_t, nid])
            e_d = float(exp_dem.loc[sim_t, nid]) * 1000.0
            o_d_clean = float(obs_dem.loc[sim_t, nid]) * 1000.0

            noise_scale_p = req.noise_level * 8.0 * (1.25 - 0.35 * node.sensor_health)
            noise_scale_d = req.noise_level * max(0.35, abs(e_d) * 0.45)
            o_p = o_p_clean + float(rng.normal(0.0, noise_scale_p))
            o_d = max(0.0, o_d_clean + float(rng.normal(0.0, noise_scale_d)))

            node_map[nid] = NodeReading(
                ward_id=node.ward_id,
                observed_pressure_m=round(o_p, 3),
                expected_pressure_m=round(e_p, 3),
                observed_demand_lps=round(o_d, 3),
                expected_demand_lps=round(e_d, 3),
                sensor_health=node.sensor_health,
            )

        for pipe in topology.pipes:
            pid = pipe.pipe_id
            e_f = float(exp_flow.loc[sim_t, pid]) * 1000.0
            o_f_clean = float(obs_flow.loc[sim_t, pid]) * 1000.0
            vel = float(obs_vel.loc[sim_t, pid])
            noise_scale_f = req.noise_level * max(0.6, abs(e_f) * 0.25)
            o_f = o_f_clean + float(rng.normal(0.0, noise_scale_f))

            pipe_map[pid] = PipeReading(
                ward_id=pipe.ward_id,
                observed_flow_lps=round(o_f, 3),
                expected_flow_lps=round(e_f, 3),
                velocity_mps=round(abs(vel), 3),
            )

        readings.append(
            TimestepReading(
                timestamp=ts,
                step_index=step_idx,
                nodes=node_map,
                pipes=pipe_map,
            )
        )

    return SimulationResult(
        metadata=SimulationMetadata(
            seed=req.seed,
            node_count=req.node_count,
            ward_count=len(topology.wards),
            duration_hours=req.duration_hours,
            timestep_minutes=req.timestep_minutes,
            total_steps=len(readings),
            engine=f"wntr-{wntr.__version__}-pdd",
            synthetic_data_disclaimer=SYNTHETIC_DATA_DISCLAIMER,
        ),
        topology=topology,
        injected_events={
            "leaks": [lk.model_dump() for lk in leaks],
            "valve_operations": [ve.model_dump() for ve in valves],
            "demand_shifts": [ds.model_dump() for ds in demands],
        },
        readings=readings,
    )
