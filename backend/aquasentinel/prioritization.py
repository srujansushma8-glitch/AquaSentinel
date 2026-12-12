"""Equity-aware incident prioritization engine for AquaSentinel."""

from __future__ import annotations

from .models import (
    ImpactContext,
    LeakAlert,
    NetworkTopology,
    NormalizedFactors,
    PrioritizationResult,
    PriorityWeights,
    RankedIncident,
    ScoreBreakdown,
)


def _clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def prioritize_incidents(
    alerts: list[LeakAlert],
    topology: NetworkTopology,
    weights: PriorityWeights | None = None,
) -> PrioritizationResult:
    """Rank incidents using Score = 100 * (w_r*R + w_i*I + w_w*W + w_d*D)."""
    w = weights or PriorityWeights()
    node_lookup = {n.node_id: n for n in topology.nodes}
    ward_lookup = {wd.ward_id: wd for wd in topology.wards}
    pipe_lookup = {p.pipe_id: p for p in topology.pipes}

    scored_items: list[dict] = []
    for alert in alerts:
        node = node_lookup.get(alert.target_id)
        ward = ward_lookup.get(alert.ward_id)
        pipe = pipe_lookup.get(alert.pipe_id)

        people_served = node.estimated_people_served if node else 1500
        hospitals = node.hospitals_served if node else 0
        schools = node.schools_served if node else 0
        facilities = list(node.critical_facilities) if node else []
        ward_vuln = ward.vulnerability_index if ward else 0.5

        # R = leak likelihood * sensor confidence
        factor_r = _clamp(alert.leak_likelihood * alert.sensor_confidence)

        # I = human impact combining hospitals, schools, people served, and ward vulnerability
        hospital_norm = _clamp(hospitals / 1.5)
        school_norm = _clamp(schools / 2.5)
        pop_norm = _clamp(people_served / 5500.0)
        factor_i = _clamp(
            0.42 * hospital_norm
            + 0.25 * school_norm
            + 0.23 * pop_norm
            + 0.10 * ward_vuln
        )

        # W = estimated water-loss severity (normalized against 14 L/s major trunk rupture scale)
        factor_w = _clamp(alert.estimated_loss_lps / 14.0)

        # D = incident duration (normalized against 360 min = 6 hours)
        factor_d = _clamp(alert.duration_minutes / 360.0)

        r_contrib = 100.0 * w.reliability * factor_r
        i_contrib = 100.0 * w.human_impact * factor_i
        w_contrib = 100.0 * w.water_loss * factor_w
        d_contrib = 100.0 * w.duration * factor_d

        score = round(r_contrib + i_contrib + w_contrib + d_contrib, 2)

        pipe_label = (
            f"{pipe.pipe_id} ({pipe.material}, {pipe.age_years} yrs)"
            if pipe
            else alert.pipe_id
        )
        if hospitals > 0:
            action = (
                f"Dispatch priority crew immediately to isolate {pipe_label} via sector "
                f"valves, establish temporary pressure bypass for {facilities[0]}, and clamp breach."
            )
        elif schools > 0:
            action = (
                f"Schedule rapid isolation of {pipe_label} ahead of school hours and deploy "
                f"acoustic pinpointing around {alert.target_id}."
            )
        else:
            action = (
                f"Deploy field crew to inspect {pipe_label} near {alert.target_id} and perform "
                f"localized leak collar repair."
            )

        facility_summary = (
            f"{hospitals} hospital(s), {schools} school(s)"
            if (hospitals or schools)
            else "no direct hospital/school nodes"
        )

        scored_items.append(
            {
                "alert": alert,
                "score": score,
                "factors": NormalizedFactors(
                    R=round(factor_r, 3),
                    I=round(factor_i, 3),
                    W=round(factor_w, 3),
                    D=round(factor_d, 3),
                ),
                "breakdown": ScoreBreakdown(
                    R_contribution=round(r_contrib, 2),
                    I_contribution=round(i_contrib, 2),
                    W_contribution=round(w_contrib, 2),
                    D_contribution=round(d_contrib, 2),
                ),
                "impact": ImpactContext(
                    estimated_people_served=people_served,
                    hospitals_affected=hospitals,
                    schools_affected=schools,
                    critical_facilities=facilities,
                    ward_vulnerability_index=round(ward_vuln, 2),
                ),
                "action": action,
                "facility_summary": facility_summary,
                "people_served": people_served,
            }
        )

    scored_items.sort(
        key=lambda item: (item["score"], item["impact"].hospitals_affected, item["people_served"]),
        reverse=True,
    )

    ranked: list[RankedIncident] = []
    for rank, item in enumerate(scored_items, start=1):
        alert: LeakAlert = item["alert"]
        f = item["factors"]
        explanation = (
            f"Ranked #{rank} ({item['score']:.1f}/100): serves ~{item['people_served']:,} "
            f"residents with {item['facility_summary']} (I={f.I:.2f}), detection reliability "
            f"R={f.R:.2f}, water-loss severity W={f.W:.2f} (~{alert.estimated_loss_lps:.1f} L/s), "
            f"and duration D={f.D:.2f} ({alert.duration_minutes} min)."
        )
        ranked.append(
            RankedIncident(
                rank=rank,
                incident_id=alert.incident_id,
                ward_id=alert.ward_id,
                target_id=alert.target_id,
                pipe_id=alert.pipe_id,
                status=alert.status,
                priority_score=item["score"],
                estimated_loss_lps=alert.estimated_loss_lps,
                duration_minutes=alert.duration_minutes,
                normalized_factors=f,
                score_breakdown=item["breakdown"],
                impact_context=item["impact"],
                recommended_action=item["action"],
                priority_explanation=explanation,
                detection_reason=alert.reason,
            )
        )

    return PrioritizationResult(weights_used=w, ranked_incidents=ranked)
