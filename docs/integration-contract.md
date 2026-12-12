# AquaSentinel Integration Contract (Suchin <-> Srujan)

> **Purpose:** Single source of truth for JSON payloads, API routes, timestamp normalization, prioritization pass-through fields, and error envelopes between **Srujan's Simulation & Intelligence Engine** and **Suchin's FastAPI Backend & Dashboard**.

---

## 1. Core Architectural Rule: No Conflicting Scoring Logic

- Srujan's simulation and intelligence engine owns hydraulic modeling, leak likelihood inference, equity weighting, priority score calculation, and prioritization method comparisons.
- Suchin's backend **persists and exposes Srujan's priority scores, equity breakdowns, and rationale verbatim**.
- During pre-integration development (`AQUASENTINEL_DATA_SOURCE=mock`), `backend/app/adapters/mock_adapter.py` supplies clearly tagged deterministic development records (`data_source: "mock_adapter"`). Switching to Srujan's live engine swaps only the adapter (`srujan_adapter.py`) or pushes batches directly into `POST /api/sync`.

---

## 2. Timestamp & Identifier Standards

| Field | Standard | Notes |
|---|---|---|
| Timestamps (`observed_at`, `started_at`, `computed_at`, `server_timestamp`) | **UTC ISO-8601 with `Z` suffix** | Format: `YYYY-MM-DDTHH:MM:SS.sssZ` (e.g., `2026-12-12T10:30:00.000Z`). Offsets (e.g., `+05:30`) are normalized to UTC; naive timestamps without timezone are rejected. |
| Event Deduplication (`event_id`, `idempotency_key`) | **Opaque string / UUID** | Globally unique per emitted reading/incident/sync event (`<= 128` chars). Replays with the same `idempotency_key` return `deduplicated` rather than inserting duplicates. |
| Chronological Ordering | `(observed_at DESC, sequence_no DESC, id DESC)` | Guarantees late-arriving offline replay batches land in exact telemetry order without corrupting live timelines. |

---

## 3. Unified Error Response Format

All `4xx` / `5xx` API errors follow a consistent JSON envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description of the failure.",
    "details": {
      "field": "observed_at"
    },
    "request_id": "req_7c4f2a8b91e0",
    "timestamp": "2026-12-12T10:32:15.120Z"
  }
}
```

Standard error codes: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `SYNC_ERROR`, `UPSTREAM_UNAVAILABLE`, `INTERNAL_ERROR`.

---

## 4. API Routes & Contract Schemas

### 4.1 `GET /api/health`
```json
{
  "status": "ok",
  "service": "aquasentinel-api",
  "version": "0.1.0",
  "database": {
    "status": "connected",
    "journal_mode": "wal"
  },
  "data_source": "mock_adapter",
  "connectivity_mode": "online",
  "last_sync_at": "2026-12-12T10:30:00.000Z",
  "pending_events": 0,
  "timestamp": "2026-12-12T10:32:15.120Z"
}
```

### 4.2 `GET /api/wards`
```json
{
  "data_source": "mock_adapter",
  "wards": [
    {
      "id": "ward-01",
      "code": "W-01",
      "name": "Indiranagar Central",
      "population": 68400,
      "vulnerability_index": 0.72,
      "critical_facilities_count": 6,
      "centroid": { "lat": 12.9784, "lng": 77.6408 },
      "boundary_geojson": {
        "type": "Polygon",
        "coordinates": [[[77.632, 12.971], [77.649, 12.971], [77.649, 12.986], [77.632, 12.986], [77.632, 12.971]]]
      },
      "monitored_nodes_count": 4,
      "active_incidents_count": 1
    }
  ]
}
```

### 4.3 `GET /api/sensors` (Pipeline Nodes & Connections)
```json
{
  "data_source": "mock_adapter",
  "summary": {
    "total_nodes": 12,
    "online_nodes": 10,
    "degraded_nodes": 1,
    "offline_nodes": 1,
    "suspected_leak_nodes": 3
  },
  "nodes": [
    {
      "id": "node-104",
      "name": "Main Trunk Junction B4",
      "node_type": "sensor",
      "ward_id": "ward-01",
      "ward_name": "Indiranagar Central",
      "lat": 12.9792,
      "lng": 77.6415,
      "elevation_m": 912.5,
      "sensor_status": "online",
      "has_active_leak": true,
      "last_seen_at": "2026-12-12T10:30:00.000Z",
      "latest_reading": {
        "event_id": "evt-rd-9001",
        "flow_lps": 42.8,
        "pressure_bar": 2.15,
        "status": "critical",
        "is_abnormal": true,
        "anomaly_reason": "Sudden pressure drop (-31%) with downstream flow divergence",
        "observed_at": "2026-12-12T10:30:00.000Z"
      }
    }
  ],
  "connections": [
    {
      "id": "edge-01",
      "from_node_id": "node-101",
      "to_node_id": "node-104",
      "diameter_mm": 450,
      "material": "ductile_iron",
      "length_m": 620.0,
      "status": "suspected_leak"
    }
  ]
}
```

### 4.4 `GET /api/readings`
Query params: `node_id`, `ward_id`, `abnormal_only`, `since`, `until`, `limit` (default 100, max 500).

```json
{
  "data_source": "mock_adapter",
  "count": 1,
  "readings": [
    {
      "id": 42,
      "event_id": "evt-rd-9001",
      "node_id": "node-104",
      "node_name": "Main Trunk Junction B4",
      "ward_id": "ward-01",
      "flow_lps": 42.8,
      "pressure_bar": 2.15,
      "status": "critical",
      "is_abnormal": true,
      "anomaly_reason": "Sudden pressure drop (-31%) with downstream flow divergence",
      "observed_at": "2026-12-12T10:30:00.000Z",
      "sequence_no": 108,
      "ingested_at": "2026-12-12T10:30:01.200Z",
      "data_source": "mock_adapter"
    }
  ]
}
```

### 4.5 `GET /api/incidents` & `GET /api/incidents/{id}`
```json
{
  "id": "inc-2026-001",
  "node_id": "node-104",
  "edge_id": "edge-01",
  "ward_id": "ward-01",
  "ward_name": "Indiranagar Central",
  "title": "Suspected High-Pressure Trunk Rupture — B4",
  "severity": "critical",
  "status": "active",
  "leak_likelihood": 0.94,
  "estimated_loss_lph": 4850.0,
  "human_impact_score": 89.5,
  "affected_population": 14200,
  "started_at": "2026-12-12T08:15:00.000Z",
  "updated_at": "2026-12-12T10:30:00.000Z",
  "resolved_at": null,
  "duration_minutes": 137,
  "priority_score": 93.4,
  "priority_rank": 1,
  "data_source": "mock_adapter"
}
```

`GET /api/incidents/{id}` extends the summary with `node`, `ward`, `priority` (full Srujan breakdown), `recommendations[]`, and `history[]`.

### 4.6 `GET /api/priorities` (Srujan Equity-Based Prioritization Schema)
```json
{
  "data_source": "mock_adapter",
  "scoring_model": "srujan-equity-v1",
  "priorities": [
    {
      "incident_id": "inc-2026-001",
      "incident_title": "Suspected High-Pressure Trunk Rupture — B4",
      "ward_id": "ward-01",
      "ward_name": "Indiranagar Central",
      "severity": "critical",
      "priority_score": 93.4,
      "priority_rank": 1,
      "scoring_model": "srujan-equity-v1",
      "equity_breakdown": {
        "vulnerable_population_score": 28.5,
        "critical_facilities_score": 24.0,
        "water_scarcity_exposure": 21.4,
        "hydraulic_loss_severity": 19.5
      },
      "rationale": "Serves 2 public clinics and high-density low-storage households experiencing 31% pressure loss.",
      "comparison_methods": [
        { "method": "equity_weighted", "label": "AquaSentinel Equity Model", "score": 93.4, "rank": 1 },
        { "method": "flow_loss_only", "label": "Volume Loss Only", "score": 76.0, "rank": 2 },
        { "method": "severity_only", "label": "Hydraulic Severity Only", "score": 82.0, "rank": 2 }
      ],
      "computed_at": "2026-12-12T10:30:00.000Z"
    }
  ]
}
```

### 4.7 `GET /api/recommendations`
All records include `advisory_only: true` to indicate recommended planning matches (never automated live dispatch).

```json
{
  "data_source": "mock_adapter",
  "advisory_notice": "Advisory recommendations only — field dispatch is managed externally.",
  "recommendations": [
    {
      "id": "rec-001",
      "incident_id": "inc-2026-001",
      "incident_title": "Suspected High-Pressure Trunk Rupture — B4",
      "ward_name": "Indiranagar Central",
      "priority_rank": 1,
      "team_id": "team-alpha",
      "team_name": "Rapid Trunk Crew Alpha",
      "specialty": "high_pressure_main_repair",
      "availability_status": "available",
      "skill_match_score": 0.96,
      "distance_km": 2.4,
      "estimated_eta_min": 18,
      "rationale": "Closest available crew certified for 450mm ductile iron trunk isolation.",
      "advisory_only": true,
      "created_at": "2026-12-12T10:30:00.000Z"
    }
  ]
}
```

### 4.8 `GET /api/analytics`
Query params: `window` (`6h` | `24h` | `7d`, default `24h`).
Returns `flow_pressure_series`, `incident_trends`, `benchmarks`, and `water_loss_metrics`.

### 4.9 `POST /api/sync` (Offline-First Push / Pull / Replay)
Supports **three flows** in one idempotent transaction boundary:
1. **Pushing buffered telemetry/incidents/priorities/operator notes** from Srujan's simulation or the browser offline queue (`events[]`).
2. **Pulling delta updates** since `last_sync_cursor` (UTC ISO-8601).
3. **Flushing backend outbox events** when recovering from `simulated_offline` mode.

Request:
```json
{
  "client_id": "dashboard-browser-01",
  "last_sync_cursor": "2026-12-12T10:00:00.000Z",
  "connectivity_action": "sync",
  "events": [
    {
      "event_id": "evt-rd-9002",
      "idempotency_key": "sim-node-104-109",
      "event_type": "sensor_reading",
      "observed_at": "2026-12-12T10:31:00.000Z",
      "sequence_no": 109,
      "payload": {
        "node_id": "node-104",
        "flow_lps": 41.2,
        "pressure_bar": 2.08,
        "status": "critical",
        "is_abnormal": true,
        "anomaly_reason": "Sustained pressure drop"
      }
    }
  ]
}
```

Supported `event_type` values: `sensor_reading`, `incident_upsert`, `priority_update`, `recommendation_upsert`, `incident_acknowledge`.
Supported `connectivity_action` values: `sync` (default), `go_offline` (demo offline mode), `go_online` (reconnect & flush outbox).

---

## 5. Srujan Coordination Checklist

Before Phase 5 integration sign-off, confirm with Srujan:
- [ ] Confirm exact ward names, IDs, and coordinate frame (WGS84 lat/lng vs local grid)
- [ ] Confirm transport mechanism (Push to `POST /api/sync` vs Python module import vs HTTP poll in `srujan_adapter.py`)
- [ ] Verify field names in `equity_breakdown` and `comparison_methods` match Srujan's intelligence engine output
- [ ] Receive landing page CSS tokens / typography / brand palette for 1:1 update of `frontend/src/styles/tokens.css`
