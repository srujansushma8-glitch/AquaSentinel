"""Dispatch benchmarking engine comparing FIFO, Largest-Leak-First, and AquaSentinel."""

from __future__ import annotations

import heapq
from typing import Literal

from .models import (
    BenchmarkImprovements,
    BenchmarkResult,
    RankedIncident,
    StrategyBenchmark,
)


StrategyName = Literal["FIFO", "Largest-Leak-First", "AquaSentinel"]


def _simulate_dispatch(
    strategy: StrategyName,
    ordered_incidents: list[RankedIncident],
    detection_step_map: dict[str, int],
    timestep_minutes: int,
    crew_count: int,
    repair_hours_per_incident: float,
) -> StrategyBenchmark:
    if not ordered_incidents:
        return StrategyBenchmark(
            strategy=strategy,
            total_water_lost_liters=0.0,
            hospital_exposure_minutes=0.0,
            school_exposure_minutes=0.0,
            population_weighted_delay_hours=0.0,
            equity_weighted_impact_score=100.0,
            dispatch_order=[],
        )

    # Track crew availability times in hours from start of dispatch horizon
    crew_free_at = [0.0 for _ in range(crew_count)]
    heapq.heapify(crew_free_at)

    total_water_liters = 0.0
    hospital_exposure_min = 0.0
    school_exposure_min = 0.0
    weighted_pop_delay = 0.0
    total_population = 0
    equity_scores: list[float] = []

    dispatch_order: list[str] = []

    for inc in ordered_incidents:
        dispatch_order.append(inc.incident_id)
        available_hr = heapq.heappop(crew_free_at)
        finish_hr = available_hr + repair_hours_per_incident
        heapq.heappush(crew_free_at, finish_hr)

        # Total active leak time = existing detected duration + time until crew finishes repair
        existing_hr = inc.duration_minutes / 60.0
        resolution_hr = finish_hr
        total_leak_hr = existing_hr + resolution_hr

        total_water_liters += inc.estimated_loss_lps * 3600.0 * total_leak_hr
        hospital_exposure_min += inc.impact_context.hospitals_affected * (resolution_hr * 60.0)
        school_exposure_min += inc.impact_context.schools_affected * (resolution_hr * 60.0)

        pop = max(1, inc.impact_context.estimated_people_served)
        weighted_pop_delay += pop * resolution_hr
        total_population += pop

        # Higher score when high-human-impact incidents are resolved earlier
        timeliness = max(0.0, 1.0 - (resolution_hr / max(1.0, len(ordered_incidents) * repair_hours_per_incident)))
        equity_scores.append(100.0 * (0.35 + 0.65 * timeliness) * (0.4 + 0.6 * inc.normalized_factors.I))

    avg_pop_delay = weighted_pop_delay / max(1, total_population)
    max_possible_equity = sum(
        100.0 * (0.4 + 0.6 * inc.normalized_factors.I) for inc in ordered_incidents
    )
    normalized_equity_score = (
        100.0 * sum(equity_scores) / max(1e-6, max_possible_equity)
    )

    return StrategyBenchmark(
        strategy=strategy,
        total_water_lost_liters=round(total_water_liters, 1),
        hospital_exposure_minutes=round(hospital_exposure_min, 1),
        school_exposure_minutes=round(school_exposure_min, 1),
        population_weighted_delay_hours=round(avg_pop_delay, 2),
        equity_weighted_impact_score=round(normalized_equity_score, 1),
        dispatch_order=dispatch_order,
    )


def compare_strategies(
    ranked_incidents: list[RankedIncident],
    detection_step_map: dict[str, int] | None = None,
    timestep_minutes: int = 15,
    crew_count: int = 1,
    repair_hours_per_incident: float = 3.0,
) -> BenchmarkResult:
    """Compare FIFO, Largest-Leak-First, and AquaSentinel prioritization strategies."""
    step_map = detection_step_map or {}

    fifo_order = sorted(
        ranked_incidents,
        key=lambda inc: (step_map.get(inc.incident_id, 0), -inc.duration_minutes, inc.incident_id),
    )
    largest_first_order = sorted(
        ranked_incidents,
        key=lambda inc: inc.estimated_loss_lps,
        reverse=True,
    )
    aquasentinel_order = sorted(
        ranked_incidents,
        key=lambda inc: inc.priority_score,
        reverse=True,
    )

    fifo_res = _simulate_dispatch(
        "FIFO",
        fifo_order,
        step_map,
        timestep_minutes,
        crew_count,
        repair_hours_per_incident,
    )
    largest_res = _simulate_dispatch(
        "Largest-Leak-First",
        largest_first_order,
        step_map,
        timestep_minutes,
        crew_count,
        repair_hours_per_incident,
    )
    aqua_res = _simulate_dispatch(
        "AquaSentinel",
        aquasentinel_order,
        step_map,
        timestep_minutes,
        crew_count,
        repair_hours_per_incident,
    )

    def _pct_reduction(baseline: float, improved: float) -> float:
        if baseline <= 0:
            return 0.0
        return round(((baseline - improved) / baseline) * 100.0, 1)

    improvements = BenchmarkImprovements(
        hospital_exposure_reduction_pct=_pct_reduction(
            fifo_res.hospital_exposure_minutes, aqua_res.hospital_exposure_minutes
        ),
        school_exposure_reduction_pct=_pct_reduction(
            fifo_res.school_exposure_minutes, aqua_res.school_exposure_minutes
        ),
        population_delay_reduction_pct=_pct_reduction(
            fifo_res.population_weighted_delay_hours, aqua_res.population_weighted_delay_hours
        ),
        water_saved_vs_fifo_liters=round(
            fifo_res.total_water_lost_liters - aqua_res.total_water_lost_liters, 1
        ),
    )

    return BenchmarkResult(
        scenario_summary={
            "incident_count": len(ranked_incidents),
            "crew_count": crew_count,
            "repair_hours_per_incident": repair_hours_per_incident,
        },
        strategies=[fifo_res, largest_res, aqua_res],
        improvements_vs_fifo=improvements,
    )
