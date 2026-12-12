"""CLI script to run AquaSentinel simulation, detection, prioritization, and benchmark comparison."""

from __future__ import annotations

import json
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from aquasentinel.benchmark import compare_strategies
from aquasentinel.detection import analyze_simulation
from aquasentinel.models import SimulationRequest
from aquasentinel.prioritization import prioritize_incidents
from aquasentinel.simulation import run_simulation


def main() -> None:
    sim = run_simulation(
        SimulationRequest(
            seed=42,
            node_count=45,
            duration_hours=24,
            timestep_minutes=15,
            scenario="multi_ward_crisis",
        )
    )
    detection = analyze_simulation(sim)
    prioritization = prioritize_incidents(detection.alerts, sim.topology)
    step_map = {a.incident_id: a.detected_at_step for a in detection.alerts}
    bench = compare_strategies(
        ranked_incidents=prioritization.ranked_incidents,
        detection_step_map=step_map,
        timestep_minutes=sim.metadata.timestep_minutes,
        crew_count=1,
        repair_hours_per_incident=3.0,
    )

    output = {
        "metadata": sim.metadata.model_dump(),
        "detection_summary": detection.summary.model_dump(),
        "filtered_events": [e.model_dump() for e in detection.filtered_events],
        "ranked_incidents": [r.model_dump() for r in prioritization.ranked_incidents],
        "benchmarks": bench.model_dump(),
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
