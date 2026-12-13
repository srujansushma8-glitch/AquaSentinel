export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown> | unknown[];
    request_id: string;
    timestamp: string;
  };
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  database: {
    status: "connected" | "error";
    journal_mode: string;
  };
  data_source: string;
  connectivity_mode: "online" | "simulated_offline";
  last_sync_at: string | null;
  pending_events: number;
  timestamp: string;
}

export interface WardSummary {
  id: string;
  code: string;
  name: string;
  population: number;
  vulnerability_index: number;
  critical_facilities_count: number;
  centroid: { lat: number; lng: number };
  boundary_geojson: {
    type: string;
    coordinates: number[][][];
  };
  monitored_nodes_count: number;
  active_incidents_count: number;
}

export interface WardsResponse {
  data_source: string;
  wards: WardSummary[];
}

export interface LatestReadingSnapshot {
  event_id: string;
  flow_lps: number;
  pressure_bar: number;
  status: string;
  is_abnormal: boolean;
  anomaly_reason: string | null;
  observed_at: string;
}

export interface PipelineNode {
  id: string;
  name: string;
  node_type: "junction" | "reservoir" | "pump" | "valve" | "sensor";
  ward_id: string;
  ward_name: string;
  lat: number;
  lng: number;
  elevation_m: number;
  sensor_status: "online" | "degraded" | "offline";
  has_active_leak: boolean;
  last_seen_at: string | null;
  latest_reading: LatestReadingSnapshot | null;
}

export interface PipeConnection {
  id: string;
  from_node_id: string;
  to_node_id: string;
  diameter_mm: number;
  material: string;
  length_m: number;
  status: "normal" | "suspected_leak" | "isolated";
}

export interface SensorsSummary {
  total_nodes: number;
  online_nodes: number;
  degraded_nodes: number;
  offline_nodes: number;
  suspected_leak_nodes: number;
}

export interface SensorsResponse {
  data_source: string;
  summary: SensorsSummary;
  nodes: PipelineNode[];
  connections: PipeConnection[];
}

export interface SensorReading {
  id: number;
  event_id: string;
  node_id: string;
  node_name: string;
  ward_id: string;
  flow_lps: number;
  pressure_bar: number;
  status: string;
  is_abnormal: boolean;
  anomaly_reason: string | null;
  observed_at: string;
  sequence_no: number;
  ingested_at: string;
  data_source: string;
}

export interface ReadingsResponse {
  data_source: string;
  count: number;
  abnormal_count: number;
  readings: SensorReading[];
}

export interface EquityBreakdown {
  vulnerable_population_score: number;
  critical_facilities_score: number;
  water_scarcity_exposure: number;
  hydraulic_loss_severity: number;
}

export interface ComparisonMethod {
  method: string;
  label: string;
  score: number;
  rank: number;
}

export interface PriorityItem {
  incident_id: string;
  incident_title: string;
  ward_id: string;
  ward_name: string;
  severity: string;
  priority_score: number;
  priority_rank: number;
  scoring_model: string;
  equity_breakdown: EquityBreakdown;
  rationale: string;
  comparison_methods: ComparisonMethod[];
  computed_at: string;
  data_source: string;
}

export interface PrioritiesResponse {
  data_source: string;
  scoring_model: string;
  count: number;
  priorities: PriorityItem[];
}

export interface RepairRecommendation {
  id: string;
  incident_id: string;
  incident_title: string;
  ward_name: string;
  priority_rank: number | null;
  team_id: string;
  team_name: string;
  specialty: string;
  availability_status: string;
  skill_match_score: number;
  distance_km: number;
  estimated_eta_min: number;
  rationale: string;
  advisory_only: boolean;
  created_at: string;
  data_source: string;
}

export interface RecommendationsResponse {
  data_source: string;
  advisory_notice: string;
  count: number;
  recommendations: RepairRecommendation[];
}

export interface IncidentItem {
  id: string;
  node_id: string;
  edge_id: string | null;
  ward_id: string;
  ward_name: string;
  title: string;
  severity: string;
  status: string;
  leak_likelihood: number;
  estimated_loss_lph: number;
  human_impact_score: number;
  affected_population: number;
  started_at: string;
  updated_at: string;
  resolved_at: string | null;
  duration_minutes: number;
  priority_score: number | null;
  priority_rank: number | null;
  data_source: string;
}

export interface IncidentsListResponse {
  data_source: string;
  count: number;
  critical_count: number;
  total_estimated_loss_lph: number;
  incidents: IncidentItem[];
}

export interface IncidentHistoryItem {
  id: number;
  incident_id: string;
  event_type: string;
  status: string;
  severity: string;
  notes: string;
  observed_at: string;
  actor: string;
  source: string;
}

export interface IncidentDetailResponse {
  incident: IncidentItem;
  node: PipelineNode;
  ward: WardSummary;
  priority: PriorityItem | null;
  recommendations: RepairRecommendation[];
  history: IncidentHistoryItem[];
}

export interface FlowPressurePoint {
  timestamp: string;
  label: string;
  avg_flow_lps: number;
  avg_pressure_bar: number;
  abnormal_readings: number;
}

export interface IncidentTrendPoint {
  bucket: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
  estimated_loss_lph: number;
}

export interface BenchmarkMetric {
  metric: string;
  current_value: number;
  benchmark_value: number;
  unit: string;
  status: string;
}

export interface WaterLossMetrics {
  total_estimated_loss_lph: number;
  projected_daily_loss_liters: number;
  critical_share_pct: number;
  top_loss_ward: string;
  potential_savings_lph: number;
}

export interface AnalyticsResponse {
  data_source: string;
  window: string;
  generated_at: string;
  flow_pressure_series: FlowPressurePoint[];
  incident_trends: IncidentTrendPoint[];
  benchmarks: BenchmarkMetric[];
  water_loss_metrics: WaterLossMetrics;
}

export type SyncEventType =
  | "sensor_reading"
  | "incident_upsert"
  | "priority_update"
  | "recommendation_upsert"
  | "incident_acknowledge";

export interface SyncEventIn {
  event_id: string;
  idempotency_key: string;
  event_type: SyncEventType;
  observed_at: string;
  sequence_no: number;
  payload: Record<string, unknown>;
}

export interface SyncPushRequest {
  client_id: string;
  last_sync_cursor?: string | null;
  connectivity_action?: "sync" | "go_offline" | "go_online";
  events: SyncEventIn[];
}

export interface SyncStatusSummary {
  connectivity_mode: "online" | "simulated_offline";
  last_successful_sync_at: string | null;
  pending_events_count: number;
  last_sync_error: string | null;
}

export interface SyncResponse {
  batch_id: string;
  status: "synced" | "buffered_offline" | "partial";
  accepted_count: number;
  deduplicated_count: number;
  rejected_count: number;
  outbox_flushed_count: number;
  errors: Array<{
    event_id: string;
    idempotency_key: string;
    code: string;
    message: string;
  }>;
  sync_status: SyncStatusSummary;
  delta: {
    cursor: string;
    new_readings_count: number;
    updated_incidents_count: number;
  };
  server_timestamp: string;
}

export interface SyncDiagnosticsResponse {
  sync_status: SyncStatusSummary;
  pending_outbox: Array<{
    event_id: string;
    event_type: string;
    status: string;
    attempts: number;
    last_error: string | null;
    created_at: string;
  }>;
  recent_batches: Array<{
    batch_id: string;
    client_id: string;
    status: string;
    accepted_count: number;
    deduplicated_count: number;
    rejected_count: number;
    completed_at: string;
  }>;
}

export interface PublicHumanImpact {
  affected_population: number | null;
  human_impact_score: number | null;
  ward_population: number;
  critical_facilities_count: number;
  vulnerability_index: number;
  summary: string;
}

export interface PublicNetworkNode {
  id: string;
  name: string;
  node_type: "junction" | "reservoir" | "pump" | "valve" | "sensor";
  ward_id: string;
  ward_code: string;
  ward_name: string;
  geographic_location: string;
  lat: number;
  lng: number;
  elevation_m: number;
  sensor_status: "online" | "degraded" | "offline";
  pressure_bar: number | null;
  flow_lps: number | null;
  pressure_variance_bar: number;
  pressure_variance_pct: number;
  leak_probability: number;
  sensor_confidence: number;
  last_updated_at: string | null;
  risk_status: "normal" | "watch" | "critical";
  risk_label: string;
  priority_score: number;
  priority_rank: number | null;
  suspected_leak_alert: string | null;
  anomaly_reason: string | null;
  estimated_loss_lph: number | null;
  human_impact: PublicHumanImpact;
}

export interface PublicNetworkEdge {
  id: string;
  from_node_id: string;
  to_node_id: string;
  diameter_mm: number;
  material: string;
  length_m: number;
  status: "normal" | "suspected_leak" | "isolated";
  corridor_path: [number, number][];
}

export interface PublicNetworkSummary {
  total_nodes: number;
  normal_nodes: number;
  watch_nodes: number;
  critical_nodes: number;
  total_connections: number;
}

export interface PublicNetworkPreviewResponse {
  city: string;
  data_source: string;
  disclaimer: string;
  center: [number, number];
  default_selected_node_id: string | null;
  summary: PublicNetworkSummary;
  nodes: PublicNetworkNode[];
  edges: PublicNetworkEdge[];
}
