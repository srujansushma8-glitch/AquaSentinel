"""Shared Pydantic schemas for simulation, detection, prioritization, and benchmarking."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field, model_validator


ScenarioName = Literal[
    "baseline",
    "single_leak",
    "multi_ward_crisis",
    "valve_and_demand_shift",
    "custom",
]


class LeakEventSpec(BaseModel):
    target_node_id: Optional[str] = None
    pipe_id: Optional[str] = None
    start_step: int = Field(default=20, ge=0)
    end_step: Optional[int] = Field(default=None, ge=1)
    leak_area_m2: float = Field(default=0.00045, gt=0, le=0.05)
    discharge_coeff: float = Field(default=0.75, gt=0, le=1.0)


class ValveEventSpec(BaseModel):
    valve_id: str
    start_step: int = Field(default=32, ge=0)
    end_step: int = Field(default=40, ge=1)
    status: Literal["CLOSED", "THROTTLED", "OPEN"] = "THROTTLED"
    setting_minor_loss: float = Field(default=120.0, ge=0.0)


class DemandShiftSpec(BaseModel):
    ward_id: str
    start_step: int = Field(default=44, ge=0)
    end_step: int = Field(default=56, ge=1)
    multiplier: float = Field(default=1.45, gt=0.1, le=3.5)
    reason: str = "Scheduled ward peak demand shift"


class SimulationRequest(BaseModel):
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    node_count: int = Field(default=45, ge=10, le=60)
    duration_hours: int = Field(default=24, ge=2, le=72)
    timestep_minutes: int = Field(default=15, ge=5, le=60)
    noise_level: float = Field(default=0.02, ge=0.0, le=0.25)
    scenario: ScenarioName = "multi_ward_crisis"
    leak_events: list[LeakEventSpec] = Field(default_factory=list)
    valve_events: list[ValveEventSpec] = Field(default_factory=list)
    demand_shifts: list[DemandShiftSpec] = Field(default_factory=list)


class WardInfo(BaseModel):
    ward_id: str
    name: str
    estimated_population: int
    hospitals: int
    schools: int
    junction_count: int
    vulnerability_index: float = Field(ge=0.0, le=1.0)


class NodeInfo(BaseModel):
    node_id: str
    node_type: Literal["junction", "reservoir", "tank"]
    ward_id: str
    x: float
    y: float
    elevation_m: float
    base_demand_lps: float
    estimated_people_served: int
    hospitals_served: int
    schools_served: int
    critical_facilities: list[str] = Field(default_factory=list)
    sensor_health: float = Field(ge=0.0, le=1.0)


class PipeInfo(BaseModel):
    pipe_id: str
    start_node: str
    end_node: str
    ward_id: str
    length_m: float
    diameter_mm: float
    material: str
    age_years: int
    roughness_hw: float


class ValveInfo(BaseModel):
    valve_id: str
    start_node: str
    end_node: str
    ward_id: str
    diameter_mm: float
    initial_status: str


class NetworkTopology(BaseModel):
    wards: list[WardInfo]
    nodes: list[NodeInfo]
    pipes: list[PipeInfo]
    valves: list[ValveInfo]


class NodeReading(BaseModel):
    ward_id: str
    observed_pressure_m: float
    expected_pressure_m: float
    observed_demand_lps: float
    expected_demand_lps: float
    sensor_health: float


class PipeReading(BaseModel):
    ward_id: str
    observed_flow_lps: float
    expected_flow_lps: float
    velocity_mps: float


class TimestepReading(BaseModel):
    timestamp: str
    step_index: int
    nodes: dict[str, NodeReading]
    pipes: dict[str, PipeReading]


class SimulationMetadata(BaseModel):
    seed: int
    node_count: int
    ward_count: int
    duration_hours: int
    timestep_minutes: int
    total_steps: int
    engine: str
    synthetic_data_disclaimer: str


class SimulationResult(BaseModel):
    metadata: SimulationMetadata
    topology: NetworkTopology
    injected_events: dict[str, list[dict]]
    readings: list[TimestepReading]


class DetectionRequest(BaseModel):
    simulation_params: Optional[SimulationRequest] = None
    simulation_result: Optional[SimulationResult] = None


class AlertEvidence(BaseModel):
    pressure_z_score: float
    flow_z_score: float
    valve_correlated: bool
    demand_shift_correlated: bool
    neighbor_corroboration: float
    sensor_health: float


class LeakAlert(BaseModel):
    incident_id: str
    target_id: str
    pipe_id: str
    ward_id: str
    status: Literal["suspected", "confirmed"]
    leak_likelihood: float = Field(ge=0.0, le=1.0)
    sensor_confidence: float = Field(ge=0.0, le=1.0)
    estimated_loss_lps: float = Field(ge=0.0)
    pressure_residual_m: float
    flow_residual_lps: float
    persistence_steps: int
    duration_minutes: int
    detected_at_step: int
    detected_at_timestamp: str
    reason: str
    evidence: AlertEvidence


class FilteredOperationalEvent(BaseModel):
    event_type: Literal["valve_operation", "demand_shift"]
    target_id: str
    ward_id: str
    step_range: list[int]
    reason: str


class DetectionSummary(BaseModel):
    total_alerts: int
    confirmed_incidents: int
    suspected_leaks: int
    filtered_operational_events: int


class DetectionResult(BaseModel):
    summary: DetectionSummary
    alerts: list[LeakAlert]
    filtered_events: list[FilteredOperationalEvent]


class PriorityWeights(BaseModel):
    reliability: float = Field(default=0.35, ge=0.0, le=1.0)
    human_impact: float = Field(default=0.35, ge=0.0, le=1.0)
    water_loss: float = Field(default=0.20, ge=0.0, le=1.0)
    duration: float = Field(default=0.10, ge=0.0, le=1.0)

    @model_validator(mode="after")
    def validate_sum(self) -> "PriorityWeights":
        total = self.reliability + self.human_impact + self.water_loss + self.duration
        if abs(total - 1.0) > 1e-4:
            raise ValueError(f"Priority weights must sum to 1.0 (got {total:.4f}).")
        return self


class PrioritizationRequest(BaseModel):
    alerts: list[LeakAlert]
    topology: NetworkTopology
    weights: PriorityWeights = Field(default_factory=PriorityWeights)


class NormalizedFactors(BaseModel):
    R: float = Field(ge=0.0, le=1.0)
    I: float = Field(ge=0.0, le=1.0)
    W: float = Field(ge=0.0, le=1.0)
    D: float = Field(ge=0.0, le=1.0)


class ScoreBreakdown(BaseModel):
    R_contribution: float
    I_contribution: float
    W_contribution: float
    D_contribution: float


class ImpactContext(BaseModel):
    estimated_people_served: int
    hospitals_affected: int
    schools_affected: int
    critical_facilities: list[str]
    ward_vulnerability_index: float


class RankedIncident(BaseModel):
    rank: int
    incident_id: str
    ward_id: str
    target_id: str
    pipe_id: str
    status: Literal["suspected", "confirmed"]
    priority_score: float
    estimated_loss_lps: float
    duration_minutes: int
    normalized_factors: NormalizedFactors
    score_breakdown: ScoreBreakdown
    impact_context: ImpactContext
    recommended_action: str
    priority_explanation: str
    detection_reason: str


class PrioritizationResult(BaseModel):
    weights_used: PriorityWeights
    ranked_incidents: list[RankedIncident]


class BenchmarkRequest(BaseModel):
    simulation_params: Optional[SimulationRequest] = None
    ranked_incidents: Optional[list[RankedIncident]] = None
    crew_count: int = Field(default=1, ge=1, le=5)
    repair_hours_per_incident: float = Field(default=3.0, gt=0.25, le=24.0)


class StrategyBenchmark(BaseModel):
    strategy: Literal["FIFO", "Largest-Leak-First", "AquaSentinel"]
    total_water_lost_liters: float
    hospital_exposure_minutes: float
    school_exposure_minutes: float
    population_weighted_delay_hours: float
    equity_weighted_impact_score: float
    dispatch_order: list[str]


class BenchmarkImprovements(BaseModel):
    hospital_exposure_reduction_pct: float
    school_exposure_reduction_pct: float
    population_delay_reduction_pct: float
    water_saved_vs_fifo_liters: float


class BenchmarkResult(BaseModel):
    scenario_summary: dict
    strategies: list[StrategyBenchmark]
    improvements_vs_fifo: BenchmarkImprovements
