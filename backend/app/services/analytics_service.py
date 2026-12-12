"""Analytics aggregation service for flow/pressure series, trends, benchmarks, and water loss."""

from __future__ import annotations

from collections import defaultdict
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import AppError
from app.db.models import Incident, PipelineNode, SensorReading
from app.schemas.analytics import (
    AnalyticsResponse,
    BenchmarkMetric,
    FlowPressurePoint,
    IncidentTrendPoint,
    WaterLossMetrics,
)
from app.schemas.common import utc_now

WINDOW_HOURS = {
    "6h": 6,
    "24h": 24,
    "7d": 24 * 7,
}


def compute_analytics(
    db: Session,
    data_source: str,
    window: str = "24h",
    ward_id: str | None = None,
) -> AnalyticsResponse:
    """Aggregate live SQLite telemetry and incident metrics for the requested time window."""
    if window not in WINDOW_HOURS:
        raise AppError(
            status_code=422,
            code="VALIDATION_ERROR",
            message="Invalid analytics window. Expected one of: 6h, 24h, 7d.",
            details={"window": window},
        )

    now = utc_now()
    cutoff = now - timedelta(hours=WINDOW_HOURS[window])

    readings_stmt = (
        select(SensorReading)
        .join(PipelineNode, SensorReading.node_id == PipelineNode.id)
        .where(SensorReading.observed_at >= cutoff)
        .order_by(SensorReading.observed_at.asc(), SensorReading.sequence_no.asc())
    )
    if ward_id:
        readings_stmt = readings_stmt.where(PipelineNode.ward_id == ward_id)
    readings = db.scalars(readings_stmt).all()

    buckets: dict[str, list[SensorReading]] = defaultdict(list)
    bucket_time = {}
    for r in readings:
        key = r.observed_at.strftime("%Y-%m-%d %H:00")
        buckets[key].append(r)
        bucket_time[key] = r.observed_at.replace(minute=0, second=0, microsecond=0)

    flow_pressure_series: list[FlowPressurePoint] = []
    for key in sorted(buckets.keys()):
        group = buckets[key]
        ts = bucket_time[key]
        label = ts.strftime("%b %d %H:00") if window == "7d" else ts.strftime("%H:%M")
        flow_pressure_series.append(
            FlowPressurePoint(
                timestamp=ts,
                label=label,
                avg_flow_lps=round(sum(x.flow_lps for x in group) / len(group), 2),
                avg_pressure_bar=round(sum(x.pressure_bar for x in group) / len(group), 2),
                abnormal_readings=sum(1 for x in group if x.is_abnormal),
            )
        )

    incidents_stmt = select(Incident).options(joinedload(Incident.ward))
    if ward_id:
        incidents_stmt = incidents_stmt.where(Incident.ward_id == ward_id)
    incidents = db.scalars(incidents_stmt).all()

    ward_buckets: dict[str, dict[str, float | int]] = {}
    for inc in incidents:
        w_name = inc.ward.name if inc.ward else inc.ward_id
        entry = ward_buckets.setdefault(
            w_name,
            {"critical": 0, "high": 0, "medium": 0, "low": 0, "loss": 0.0},
        )
        if inc.severity in {"critical", "high", "medium", "low"}:
            entry[inc.severity] = int(entry[inc.severity]) + 1
        if inc.status != "resolved":
            entry["loss"] = float(entry["loss"]) + inc.estimated_loss_lph

    incident_trends = [
        IncidentTrendPoint(
            bucket=ward_name,
            critical=int(vals["critical"]),
            high=int(vals["high"]),
            medium=int(vals["medium"]),
            low=int(vals["low"]),
            estimated_loss_lph=round(float(vals["loss"]), 2),
        )
        for ward_name, vals in sorted(
            ward_buckets.items(), key=lambda item: float(item[1]["loss"]), reverse=True
        )
    ]

    nodes_stmt = select(PipelineNode)
    if ward_id:
        nodes_stmt = nodes_stmt.where(PipelineNode.ward_id == ward_id)
    nodes = db.scalars(nodes_stmt).all()
    total_nodes = len(nodes)
    online_nodes = sum(1 for n in nodes if n.sensor_status == "online")
    sensor_uptime_pct = round((online_nodes / total_nodes) * 100, 1) if total_nodes else 0.0

    avg_pressure = (
        round(sum(r.pressure_bar for r in readings) / len(readings), 2) if readings else 0.0
    )
    abnormal_rate_pct = (
        round((sum(1 for r in readings if r.is_abnormal) / len(readings)) * 100, 1)
        if readings
        else 0.0
    )

    active_incidents = [i for i in incidents if i.status != "resolved"]
    total_loss_lph = round(sum(i.estimated_loss_lph for i in active_incidents), 2)
    critical_loss_lph = round(
        sum(i.estimated_loss_lph for i in active_incidents if i.severity == "critical"), 2
    )
    critical_share_pct = (
        round((critical_loss_lph / total_loss_lph) * 100, 1) if total_loss_lph > 0 else 0.0
    )
    top_loss_ward = incident_trends[0].bucket if incident_trends else "None"

    benchmarks = [
        BenchmarkMetric(
            metric="Mean Network Pressure",
            current_value=avg_pressure,
            benchmark_value=3.2,
            unit="bar",
            status="below_target" if avg_pressure < 3.2 else "on_target",
        ),
        BenchmarkMetric(
            metric="Sensor Fleet Availability",
            current_value=sensor_uptime_pct,
            benchmark_value=95.0,
            unit="%",
            status="below_target" if sensor_uptime_pct < 95.0 else "on_target",
        ),
        BenchmarkMetric(
            metric="Abnormal Telemetry Ratio",
            current_value=abnormal_rate_pct,
            benchmark_value=8.0,
            unit="%",
            status="above_threshold" if abnormal_rate_pct > 8.0 else "on_target",
        ),
        BenchmarkMetric(
            metric="Active Water Loss Rate",
            current_value=total_loss_lph,
            benchmark_value=3500.0,
            unit="L/hr",
            status="above_threshold" if total_loss_lph > 3500.0 else "on_target",
        ),
    ]

    water_loss_metrics = WaterLossMetrics(
        total_estimated_loss_lph=total_loss_lph,
        projected_daily_loss_liters=round(total_loss_lph * 24.0, 0),
        critical_share_pct=critical_share_pct,
        top_loss_ward=top_loss_ward,
        potential_savings_lph=round(critical_loss_lph * 0.85, 2),
    )

    return AnalyticsResponse(
        data_source=data_source,
        window=window,
        generated_at=now,
        flow_pressure_series=flow_pressure_series,
        incident_trends=incident_trends,
        benchmarks=benchmarks,
        water_loss_metrics=water_loss_metrics,
    )
