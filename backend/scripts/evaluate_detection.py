"""Evaluate AquaSentinel leak detection across multiple simulation seeds."""

from __future__ import annotations

import argparse
from collections import defaultdict
import json
from pathlib import Path
import sys
from typing import Any

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from aquasentinel.detection import analyze_simulation
from aquasentinel.models import DetectionResult, NetworkTopology, ScenarioName, SimulationRequest, SimulationResult
from aquasentinel.simulation import run_simulation


def _build_node_neighbors(topology: NetworkTopology) -> dict[str, set[str]]:
    neighbors: dict[str, set[str]] = defaultdict(set)
    for pipe in topology.pipes:
        neighbors[pipe.start_node].add(pipe.end_node)
        neighbors[pipe.end_node].add(pipe.start_node)
    return neighbors


def _is_within_leak_window(detected_step: int, start_step: int, end_step: int | None) -> bool:
    if detected_step < start_step:
        return False
    if end_step is not None and detected_step > end_step:
        return False
    return True


def _match_alerts_to_ground_truth(
    sim: SimulationResult,
    detection: DetectionResult,
) -> dict[str, Any]:
    """Match detected alerts 1-to-1 against injected_events['leaks'] ground truth."""
    gt_leaks = sim.injected_events.get("leaks", [])
    alerts = detection.alerts
    neighbors = _build_node_neighbors(sim.topology)
    node_ward = {n.node_id: n.ward_id for n in sim.topology.nodes}
    dt_minutes = sim.metadata.timestep_minutes

    matched_gt: set[int] = set()
    matched_alerts: set[int] = set()
    delay_steps_list: list[int] = []
    delay_minutes_list: list[float] = []

    # Pass 1: exact node_id or pipe_id matches
    for gt_idx, gt in enumerate(gt_leaks):
        gt_node = gt.get("target_node_id")
        gt_pipe = gt.get("pipe_id")
        start_step = int(gt.get("start_step", 0))
        end_step_raw = gt.get("end_step")
        end_step = int(end_step_raw) if end_step_raw is not None else None

        best_alert_idx: int | None = None
        best_step = 10**9
        for a_idx, alert in enumerate(alerts):
            if a_idx in matched_alerts:
                continue
            if not _is_within_leak_window(alert.detected_at_step, start_step, end_step):
                continue
            exact_node = gt_node is not None and alert.target_id == gt_node
            exact_pipe = gt_pipe is not None and alert.pipe_id == gt_pipe
            if (exact_node or exact_pipe) and alert.detected_at_step < best_step:
                best_step = alert.detected_at_step
                best_alert_idx = a_idx

        if best_alert_idx is not None:
            matched_gt.add(gt_idx)
            matched_alerts.add(best_alert_idx)
            delay_steps = max(0, best_step - start_step)
            delay_steps_list.append(delay_steps)
            delay_minutes_list.append(float(delay_steps * dt_minutes))

    # Pass 2: 1-hop neighbor fallback within the same ward for unmatched leaks
    for gt_idx, gt in enumerate(gt_leaks):
        if gt_idx in matched_gt:
            continue
        gt_node = gt.get("target_node_id")
        if not gt_node:
            continue
        gt_ward = node_ward.get(gt_node)
        nbrs = neighbors.get(gt_node, set())
        start_step = int(gt.get("start_step", 0))
        end_step_raw = gt.get("end_step")
        end_step = int(end_step_raw) if end_step_raw is not None else None

        best_alert_idx = None
        best_step = 10**9
        for a_idx, alert in enumerate(alerts):
            if a_idx in matched_alerts:
                continue
            if not _is_within_leak_window(alert.detected_at_step, start_step, end_step):
                continue
            if gt_ward and alert.ward_id != gt_ward:
                continue
            if alert.target_id in nbrs and alert.detected_at_step < best_step:
                best_step = alert.detected_at_step
                best_alert_idx = a_idx

        if best_alert_idx is not None:
            matched_gt.add(gt_idx)
            matched_alerts.add(best_alert_idx)
            delay_steps = max(0, best_step - start_step)
            delay_steps_list.append(delay_steps)
            delay_minutes_list.append(float(delay_steps * dt_minutes))

    tp = len(matched_gt)
    fp = len(alerts) - len(matched_alerts)
    fn = len(gt_leaks) - len(matched_gt)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    mean_delay_steps = (
        sum(delay_steps_list) / len(delay_steps_list) if delay_steps_list else None
    )
    mean_delay_min = (
        sum(delay_minutes_list) / len(delay_minutes_list) if delay_minutes_list else None
    )

    return {
        "injected_leaks": len(gt_leaks),
        "total_alerts": len(alerts),
        "true_positives": tp,
        "false_alarms": fp,
        "missed_leaks": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "delay_steps": delay_steps_list,
        "delay_minutes": delay_minutes_list,
        "mean_detection_delay_steps": (
            round(mean_delay_steps, 2) if mean_delay_steps is not None else None
        ),
        "mean_detection_delay_minutes": (
            round(mean_delay_min, 2) if mean_delay_min is not None else None
        ),
    }


def evaluate_seeds(
    *,
    num_seeds: int = 30,
    start_seed: int = 1,
    node_count: int = 45,
    duration_hours: int = 24,
    timestep_minutes: int = 15,
    noise_level: float = 0.02,
    scenario: ScenarioName = "multi_ward_crisis",
) -> dict[str, Any]:
    """Run WNTR simulation + leak detection across `num_seeds` seeds and aggregate metrics."""
    per_seed: list[dict[str, Any]] = []
    all_delay_steps: list[int] = []
    all_delay_minutes: list[float] = []
    total_injected = 0
    total_alerts = 0
    total_tp = 0
    total_fp = 0
    total_fn = 0

    for seed in range(start_seed, start_seed + num_seeds):
        sim = run_simulation(
            SimulationRequest(
                seed=seed,
                node_count=node_count,
                duration_hours=duration_hours,
                timestep_minutes=timestep_minutes,
                noise_level=noise_level,
                scenario=scenario,
            )
        )
        detection = analyze_simulation(sim)
        metrics = _match_alerts_to_ground_truth(sim, detection)

        total_injected += metrics["injected_leaks"]
        total_alerts += metrics["total_alerts"]
        total_tp += metrics["true_positives"]
        total_fp += metrics["false_alarms"]
        total_fn += metrics["missed_leaks"]
        all_delay_steps.extend(metrics["delay_steps"])
        all_delay_minutes.extend(metrics["delay_minutes"])

        per_seed.append(
            {
                "seed": seed,
                "injected_leaks": metrics["injected_leaks"],
                "total_alerts": metrics["total_alerts"],
                "true_positives": metrics["true_positives"],
                "false_alarms": metrics["false_alarms"],
                "missed_leaks": metrics["missed_leaks"],
                "precision": metrics["precision"],
                "recall": metrics["recall"],
                "mean_detection_delay_steps": metrics["mean_detection_delay_steps"],
                "mean_detection_delay_minutes": metrics["mean_detection_delay_minutes"],
            }
        )

    precision = total_tp / (total_tp + total_fp) if (total_tp + total_fp) > 0 else 0.0
    recall = total_tp / (total_tp + total_fn) if (total_tp + total_fn) > 0 else 0.0
    f1 = (
        (2 * precision * recall / (precision + recall))
        if (precision + recall) > 0
        else 0.0
    )
    mean_delay_steps = (
        sum(all_delay_steps) / len(all_delay_steps) if all_delay_steps else None
    )
    mean_delay_minutes = (
        sum(all_delay_minutes) / len(all_delay_minutes) if all_delay_minutes else None
    )

    return {
        "config": {
            "num_seeds": num_seeds,
            "start_seed": start_seed,
            "node_count": node_count,
            "duration_hours": duration_hours,
            "timestep_minutes": timestep_minutes,
            "noise_level": noise_level,
            "scenario": scenario,
        },
        "summary": {
            "total_seeds": num_seeds,
            "total_injected_leaks": total_injected,
            "total_alerts": total_alerts,
            "true_positives": total_tp,
            "false_alarms": total_fp,
            "missed_leaks": total_fn,
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1_score": round(f1, 4),
            "false_alarm_rate_per_run": round(total_fp / max(1, num_seeds), 4),
            "mean_detection_delay_steps": (
                round(mean_delay_steps, 2) if mean_delay_steps is not None else None
            ),
            "mean_detection_delay_minutes": (
                round(mean_delay_minutes, 2) if mean_delay_minutes is not None else None
            ),
        },
        "per_seed": per_seed,
    }


def _format_summary_table(report: dict[str, Any]) -> str:
    header = (
        f"{'Seed':>6} | {'Inj':>4} | {'Alerts':>6} | {'TP':>4} | "
        f"{'FP':>4} | {'FN':>4} | {'Prec':>7} | {'Recall':>7} | {'Delay(m)':>9}"
    )
    divider = "-" * len(header)
    lines = [header, divider]

    for row in report["per_seed"]:
        delay_str = (
            f"{row['mean_detection_delay_minutes']:.1f}"
            if row["mean_detection_delay_minutes"] is not None
            else "N/A"
        )
        lines.append(
            f"{row['seed']:>6} | {row['injected_leaks']:>4} | {row['total_alerts']:>6} | "
            f"{row['true_positives']:>4} | {row['false_alarms']:>4} | {row['missed_leaks']:>4} | "
            f"{row['precision']:>7.3f} | {row['recall']:>7.3f} | {delay_str:>9}"
        )

    s = report["summary"]
    total_delay_str = (
        f"{s['mean_detection_delay_minutes']:.1f}"
        if s["mean_detection_delay_minutes"] is not None
        else "N/A"
    )
    lines.append(divider)
    lines.append(
        f"{'TOTAL':>6} | {s['total_injected_leaks']:>4} | {s['total_alerts']:>6} | "
        f"{s['true_positives']:>4} | {s['false_alarms']:>4} | {s['missed_leaks']:>4} | "
        f"{s['precision']:>7.3f} | {s['recall']:>7.3f} | {total_delay_str:>9}"
    )
    return "\n".join(lines)


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Evaluate AquaSentinel leak detection across multiple simulation seeds."
    )
    parser.add_argument("--seeds", type=int, default=30, help="Number of seeds to run.")
    parser.add_argument("--start-seed", type=int, default=1, help="First simulation seed.")
    parser.add_argument("--node-count", type=int, default=45, help="Network junction count.")
    parser.add_argument("--duration-hours", type=int, default=24, help="Simulation duration in hours.")
    parser.add_argument("--timestep-minutes", type=int, default=15, help="Reporting interval in minutes.")
    parser.add_argument("--noise-level", type=float, default=0.02, help="Sensor noise level.")
    parser.add_argument(
        "--scenario",
        type=str,
        default="multi_ward_crisis",
        choices=["baseline", "single_leak", "multi_ward_crisis", "valve_and_demand_shift"],
        help="Simulation scenario to evaluate.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=BACKEND_ROOT / "data" / "detection_evaluation.json",
        help="Output JSON report path.",
    )
    return parser.parse_args()


def main() -> None:
    args = _parse_args()
    report = evaluate_seeds(
        num_seeds=args.seeds,
        start_seed=args.start_seed,
        node_count=args.node_count,
        duration_hours=args.duration_hours,
        timestep_minutes=args.timestep_minutes,
        noise_level=args.noise_level,
        scenario=args.scenario,
    )
    print(_format_summary_table(report))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nWrote JSON report to {args.output}")


if __name__ == "__main__":
    main()
