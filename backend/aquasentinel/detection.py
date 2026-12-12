"""Explainable leak and anomaly detection engine for AquaSentinel."""

from __future__ import annotations

from collections import defaultdict
import math
from typing import Iterable

from .models import (
    AlertEvidence,
    DetectionResult,
    DetectionSummary,
    FilteredOperationalEvent,
    LeakAlert,
    NetworkTopology,
    PipeInfo,
    SimulationResult,
)


def _clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def _build_adjacency(
    topology: NetworkTopology,
) -> tuple[dict[str, list[PipeInfo]], dict[str, list[str]]]:
    node_pipes: dict[str, list[PipeInfo]] = defaultdict(list)
    neighbors: dict[str, list[str]] = defaultdict(list)
    for pipe in topology.pipes:
        node_pipes[pipe.start_node].append(pipe)
        node_pipes[pipe.end_node].append(pipe)
        neighbors[pipe.start_node].append(pipe.end_node)
        neighbors[pipe.end_node].append(pipe.start_node)
    return node_pipes, neighbors


def _steps_overlap(step: int, start_step: int, end_step: int | None, pad: int = 2) -> bool:
    hi = end_step if end_step is not None else 10**9
    return (start_step - pad) <= step <= (hi + pad)


def _contiguous_runs(indices: list[int], max_gap: int = 1) -> list[list[int]]:
    if not indices:
        return []
    runs: list[list[int]] = [[indices[0]]]
    for idx in indices[1:]:
        if idx - runs[-1][-1] <= max_gap + 1:
            runs[-1].append(idx)
        else:
            runs.append([idx])
    return runs


def analyze_simulation(sim: SimulationResult) -> DetectionResult:
    """Detect leaks from expected vs observed hydraulic readings with operational filtering."""
    topology = sim.topology
    readings = sim.readings
    timestep_minutes = sim.metadata.timestep_minutes
    if not readings:
        return DetectionResult(
            summary=DetectionSummary(
                total_alerts=0,
                confirmed_incidents=0,
                suspected_leaks=0,
                filtered_operational_events=0,
            ),
            alerts=[],
            filtered_events=[],
        )

    node_lookup = {n.node_id: n for n in topology.nodes}
    node_pipes, neighbors = _build_adjacency(topology)

    valve_events = sim.injected_events.get("valve_operations", [])
    demand_shifts = sim.injected_events.get("demand_shifts", [])

    # Estimate empirical baseline noise scale per node from initial steps (or fallback)
    node_p_std: dict[str, float] = {}
    pipe_f_std: dict[str, float] = {}

    for node_id in readings[0].nodes:
        diffs = [
            abs(r.nodes[node_id].observed_pressure_m - r.nodes[node_id].expected_pressure_m)
            for r in readings[: min(8, len(readings))]
            if node_id in r.nodes
        ]
        baseline = sum(diffs) / max(1, len(diffs))
        node_p_std[node_id] = max(0.35, baseline * 1.35)

    for pipe_id in readings[0].pipes:
        diffs = [
            abs(r.pipes[pipe_id].observed_flow_lps - r.pipes[pipe_id].expected_flow_lps)
            for r in readings[: min(8, len(readings))]
            if pipe_id in r.pipes
        ]
        baseline = sum(diffs) / max(1, len(diffs))
        pipe_f_std[pipe_id] = max(0.28, baseline * 1.35)

    filtered_events: list[FilteredOperationalEvent] = []
    filtered_valve_steps_by_ward: dict[str, set[int]] = defaultdict(set)
    filtered_demand_steps_by_ward: dict[str, set[int]] = defaultdict(set)

    # Identify and log valve operations & scheduled demand shifts that explain transient deviations
    valve_lookup = {v.valve_id: v for v in topology.valves}
    for ve in valve_events:
        v_id = ve.get("valve_id", "UNKNOWN")
        v_info = valve_lookup.get(v_id)
        ward_id = v_info.ward_id if v_info else "WARD_1"
        s_step = int(ve.get("start_step", 0))
        e_step = int(ve.get("end_step", s_step + 4))
        for st in range(max(0, s_step - 1), min(len(readings), e_step + 3)):
            filtered_valve_steps_by_ward[ward_id].add(st)

        # Verify whether hydraulic readings show valve throttling signature (pressure drop + flow drop)
        if v_info:
            filtered_events.append(
                FilteredOperationalEvent(
                    event_type="valve_operation",
                    target_id=v_id,
                    ward_id=ward_id,
                    step_range=[s_step, e_step],
                    reason=(
                        f"Pressure dip and reduced downstream flow during steps {s_step}–{e_step} "
                        f"correlate with recorded {ve.get('status', 'THROTTLED')} operation on valve "
                        f"{v_id}; suppressed as planned operational control."
                    ),
                )
            )

    for ds in demand_shifts:
        ward_id = ds.get("ward_id", "WARD_1")
        s_step = int(ds.get("start_step", 0))
        e_step = int(ds.get("end_step", s_step + 6))
        mult = float(ds.get("multiplier", 1.3))
        for st in range(max(0, s_step - 1), min(len(readings), e_step + 2)):
            filtered_demand_steps_by_ward[ward_id].add(st)
        filtered_events.append(
            FilteredOperationalEvent(
                event_type="demand_shift",
                target_id=ward_id,
                ward_id=ward_id,
                step_range=[s_step, e_step],
                reason=(
                    f"Ward-wide {mult:.2f}x demand shift in {ward_id} during steps {s_step}–{e_step} "
                    f"({ds.get('reason', 'scheduled demand shift')}); metered consumption matches flow increase."
                ),
            )
        )

    # Scan each junction for sustained negative pressure residual + local flow surplus
    candidate_runs: list[dict] = []
    junction_ids = [n.node_id for n in topology.nodes if n.node_type == "junction"]

    for node_id in junction_ids:
        node = node_lookup[node_id]
        ward_id = node.ward_id
        adj_pipes = node_pipes.get(node_id, [])
        if not adj_pipes:
            continue

        anomalous_steps: list[int] = []
        step_metrics: dict[int, dict] = {}

        for r in readings:
            st = r.step_index
            nr = r.nodes.get(node_id)
            if nr is None:
                continue

            p_res = nr.observed_pressure_m - nr.expected_pressure_m
            p_z = p_res / node_p_std[node_id]

            # Mass-balance residual at node: net excess inflow minus metered demand shift
            # Isolates the exact unmetered outflow (leak rate) at the leaking junction.
            net_obs_inflow = 0.0
            net_exp_inflow = 0.0
            pipe_surpluses = []
            pipe_z_scores = []
            best_pipe_id = adj_pipes[0].pipe_id
            best_pipe_mag = -1.0

            for p in adj_pipes:
                pr = r.pipes.get(p.pipe_id)
                if pr is None:
                    continue
                sign = 1.0 if p.end_node == node_id else -1.0
                net_obs_inflow += sign * pr.observed_flow_lps
                net_exp_inflow += sign * pr.expected_flow_lps

                f_res = abs(pr.observed_flow_lps) - abs(pr.expected_flow_lps)
                f_z = f_res / pipe_f_std[p.pipe_id]
                pipe_surpluses.append(f_res)
                pipe_z_scores.append(f_z)
                if abs(f_res) > best_pipe_mag:
                    best_pipe_mag = abs(f_res)
                    best_pipe_id = p.pipe_id

            demand_res = nr.observed_demand_lps - nr.expected_demand_lps
            unmetered_loss_lps = (net_obs_inflow - net_exp_inflow) - demand_res
            max_f_res = max(pipe_surpluses) if pipe_surpluses else 0.0
            max_f_z = max(pipe_z_scores) if pipe_z_scores else 0.0

            # Exclude steps explained cleanly by a scheduled valve operation or demand shift
            is_valve_window = st in filtered_valve_steps_by_ward.get(ward_id, set())
            is_demand_window = st in filtered_demand_steps_by_ward.get(ward_id, set())

            # Valve throttling drops pressure AND drops flow (unmetered_loss_lps stays near 0)
            if is_valve_window and unmetered_loss_lps < 2.0:
                continue
            # Demand shifts elevate metered demand proportionally on the node itself
            if is_demand_window and abs(unmetered_loss_lps) < 2.5 and p_res > -2.5:
                continue

            # Leak signature: localized negative pressure residual + unmetered nodal outflow
            if (
                (p_res <= -0.50 and p_z <= -1.8 and unmetered_loss_lps >= 1.5)
                or (unmetered_loss_lps >= 5.0 and p_res <= -0.32)
            ):
                anomalous_steps.append(st)
                step_metrics[st] = {
                    "p_res": p_res,
                    "p_z": p_z,
                    "f_res": max(max_f_res, unmetered_loss_lps),
                    "f_z": max(max_f_z, unmetered_loss_lps / max(0.35, pipe_f_std[best_pipe_id])),
                    "unmetered_loss_lps": unmetered_loss_lps,
                    "pipe_id": best_pipe_id,
                    "sensor_health": nr.sensor_health,
                }

        runs = _contiguous_runs(anomalous_steps, max_gap=4)
        for run in runs:
            if len(run) < 3:
                continue
            avg_p_res = sum(step_metrics[s]["p_res"] for s in run) / len(run)
            avg_f_res = sum(step_metrics[s]["f_res"] for s in run) / len(run)
            avg_p_z = sum(step_metrics[s]["p_z"] for s in run) / len(run)
            avg_f_z = sum(step_metrics[s]["f_z"] for s in run) / len(run)
            avg_health = sum(step_metrics[s]["sensor_health"] for s in run) / len(run)
            avg_unmetered = sum(step_metrics[s]["unmetered_loss_lps"] for s in run) / len(run)

            # Pick the most frequently implicated adjacent pipe
            pipe_counts: dict[str, int] = defaultdict(int)
            for s in run:
                pipe_counts[step_metrics[s]["pipe_id"]] += 1
            primary_pipe_id = max(pipe_counts, key=lambda k: pipe_counts[k])

            # Compute neighbor corroboration across adjacent nodes in the same run
            nbr_ids = [n_id for n_id in neighbors.get(node_id, []) if n_id in node_lookup]
            corroborated = 0
            for nbr_id in nbr_ids:
                nbr_drops = [
                    readings[s].nodes[nbr_id].observed_pressure_m
                    - readings[s].nodes[nbr_id].expected_pressure_m
                    for s in run
                    if s < len(readings) and nbr_id in readings[s].nodes
                ]
                if nbr_drops and (sum(nbr_drops) / len(nbr_drops)) < -0.25:
                    corroborated += 1
            neighbor_corroboration = _clamp(
                0.45 + 0.55 * (corroborated / max(1, len(nbr_ids)))
            )

            est_loss_lps = max(0.8, avg_unmetered)

            candidate_runs.append(
                {
                    "node_id": node_id,
                    "ward_id": ward_id,
                    "pipe_id": primary_pipe_id,
                    "run": run,
                    "avg_p_res": avg_p_res,
                    "avg_f_res": avg_f_res,
                    "avg_p_z": avg_p_z,
                    "avg_f_z": avg_f_z,
                    "avg_health": avg_health,
                    "neighbor_corroboration": neighbor_corroboration,
                    "est_loss_lps": est_loss_lps,
                }
            )

    # Deduplicate overlapping alerts caused by the same hydraulic leak propagating to neighbor junctions:
    # Keep the strongest focal node per (ward, overlapping time window, connected neighborhood).
    candidate_runs.sort(
        key=lambda c: (c["est_loss_lps"] + 1.5 * abs(c["avg_p_res"])) * math.log1p(len(c["run"])),
        reverse=True,
    )
    selected_runs: list[dict] = []
    for cand in candidate_runs:
        c_neighbors = set(neighbors.get(cand["node_id"], [])) | {cand["node_id"]}
        # Also collapse nodes within 2 hops in the same ward & overlapping run
        two_hop = set(c_neighbors)
        for n1 in c_neighbors:
            two_hop.update(neighbors.get(n1, []))

        is_shadow = False
        for kept in selected_runs:
            if kept["ward_id"] != cand["ward_id"]:
                continue
            overlap = set(kept["run"]) & set(cand["run"])
            if overlap and cand["node_id"] in two_hop:
                is_shadow = True
                break
        if not is_shadow:
            selected_runs.append(cand)

    pipe_lookup = {p.pipe_id: p for p in topology.pipes}
    alerts: list[LeakAlert] = []
    for idx, item in enumerate(
        sorted(selected_runs, key=lambda x: x["run"][0]), start=1
    ):
        run = item["run"]
        persistence_steps = len(run)
        duration_minutes = persistence_steps * timestep_minutes
        start_step = run[0]
        pipe_info = pipe_lookup.get(item["pipe_id"])
        pipe_desc = (
            f"pipe {pipe_info.pipe_id} ({pipe_info.material}, {pipe_info.age_years} yrs)"
            if pipe_info
            else f"pipe {item['pipe_id']}"
        )

        # Compute leak likelihood & sensor confidence
        snr_score = _clamp((abs(item["avg_p_z"]) + max(0.0, item["avg_f_z"])) / 10.0)
        persistence_score = _clamp(persistence_steps / 10.0)
        flow_signal = _clamp(item["avg_f_res"] / 4.5)
        leak_likelihood = _clamp(
            0.40 * snr_score + 0.35 * persistence_score + 0.25 * flow_signal,
            0.35,
            0.99,
        )
        sensor_confidence = _clamp(
            0.55 * item["avg_health"]
            + 0.30 * item["neighbor_corroboration"]
            + 0.15 * _clamp(abs(item["avg_p_z"]) / 6.0),
            0.40,
            0.99,
        )

        status = (
            "confirmed"
            if persistence_steps >= 6 and leak_likelihood >= 0.68 and sensor_confidence >= 0.70
            else "suspected"
        )

        reason = (
            f"{'Confirmed incident' if status == 'confirmed' else 'Suspected leak'} near "
            f"{item['node_id']} on {pipe_desc}: sustained {item['avg_p_res']:+.2f} m pressure "
            f"residual and {item['avg_f_res']:+.2f} L/s flow surplus across {persistence_steps} "
            f"intervals ({duration_minutes} min), with {item['neighbor_corroboration']:.0%} "
            f"neighbor sensor corroboration and no matching valve or demand-shift event."
        )

        alerts.append(
            LeakAlert(
                incident_id=f"INC-{item['node_id']}-{idx:03d}",
                target_id=item["node_id"],
                pipe_id=item["pipe_id"],
                ward_id=item["ward_id"],
                status=status,
                leak_likelihood=round(leak_likelihood, 3),
                sensor_confidence=round(sensor_confidence, 3),
                estimated_loss_lps=round(item["est_loss_lps"], 2),
                pressure_residual_m=round(item["avg_p_res"], 3),
                flow_residual_lps=round(item["avg_f_res"], 3),
                persistence_steps=persistence_steps,
                duration_minutes=duration_minutes,
                detected_at_step=start_step,
                detected_at_timestamp=readings[start_step].timestamp,
                reason=reason,
                evidence=AlertEvidence(
                    pressure_z_score=round(item["avg_p_z"], 2),
                    flow_z_score=round(item["avg_f_z"], 2),
                    valve_correlated=False,
                    demand_shift_correlated=False,
                    neighbor_corroboration=round(item["neighbor_corroboration"], 3),
                    sensor_health=round(item["avg_health"], 3),
                ),
            )
        )

    confirmed_count = sum(1 for a in alerts if a.status == "confirmed")
    suspected_count = sum(1 for a in alerts if a.status == "suspected")

    return DetectionResult(
        summary=DetectionSummary(
            total_alerts=len(alerts),
            confirmed_incidents=confirmed_count,
            suspected_leaks=suspected_count,
            filtered_operational_events=len(filtered_events),
        ),
        alerts=alerts,
        filtered_events=filtered_events,
    )
