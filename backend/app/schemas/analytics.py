"""Analytics charts, trend metrics, and benchmark schemas."""

from __future__ import annotations

from app.schemas.common import APIModel, UTCTimestamp


class FlowPressurePoint(APIModel):
    """Aggregated flow and pressure bucket for Recharts line/area charts."""

    timestamp: UTCTimestamp
    label: str
    avg_flow_lps: float
    avg_pressure_bar: float
    abnormal_readings: int


class IncidentTrendPoint(APIModel):
    """Incident severity distribution by time window or ward."""

    bucket: str
    critical: int
    high: int
    medium: int
    low: int
    estimated_loss_lph: float


class BenchmarkMetric(APIModel):
    """Comparison against municipal infrastructure target baselines."""

    metric: str
    current_value: float
    benchmark_value: float
    unit: str
    status: str


class WaterLossMetrics(APIModel):
    """Estimated water-loss and recovery opportunity KPIs."""

    total_estimated_loss_lph: float
    projected_daily_loss_liters: float
    critical_share_pct: float
    top_loss_ward: str
    potential_savings_lph: float


class AnalyticsResponse(APIModel):
    """Response wrapper for GET /api/analytics."""

    data_source: str
    window: str
    generated_at: UTCTimestamp
    flow_pressure_series: list[FlowPressurePoint]
    incident_trends: list[IncidentTrendPoint]
    benchmarks: list[BenchmarkMetric]
    water_loss_metrics: WaterLossMetrics
