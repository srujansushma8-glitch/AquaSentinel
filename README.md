# AquaSentinel — Water Infrastructure Intelligence Platform

Software-based municipal water infrastructure monitoring, suspected leak detection, human-impact prioritization, advisory repair planning, and offline-first synchronization platform.

> **Branch:** `feature/suchin-backend-dashboard`  
> **Ownership:** Suchin Gowda (FastAPI backend, SQLite WAL persistence, offline-first synchronization, Next.js dashboard, interactive Leaflet pipeline map, and Srujan integration contract).

---

## Architecture & Directory Layout

```mermaid
flowchart LR
  subgraph Frontend["Frontend (Next.js :3000)"]
    UI["App Router Dashboard & Map UI"]
    IDB["IndexedDB (aquasentinel_offline_v1)"]
    UI -->|"Queue offline actions"| IDB
  end

  subgraph Backend["FastAPI Backend (:8000)"]
    API["REST API (/api/..., /docs)"]
    SYNC["Sync Engine (POST /api/sync)"]
    DB[("SQLite WAL + Outbox / Dedup")]
    ADP["SimulationAdapter Boundary"]
    MOCK["MockAdapter"]
    SRJ["SrujanEngineAdapter"]

    API --> DB
    SYNC --> DB
    API --> ADP
    ADP -->|"mock_adapter"| MOCK
    ADP -->|"srujan_engine"| SRJ
  end

  subgraph Engine["Simulation & Intelligence Engine (:8001)"]
    SIM["WNTR/EPANET 3-Ward Simulation"]
    DET["Residual & Mass-Balance Detection"]
    PRIO["Equity Prioritization Engine"]
    ENG["Engine API (/snapshot, /api/v1/...)"]

    SIM --> DET --> PRIO --> ENG
  end

  UI -->|"REST + Bearer Auth"| API
  IDB -->|"Reconnect flush"| SYNC
  SRJ -->|"GET /snapshot"| ENG
```

```text
aquasentinel/
├── backend/                     # FastAPI REST API + SQLite WAL + Offline Sync Engine
│   ├── app/
│   │   ├── adapters/            # SimulationAdapter boundary (mock_adapter.py -> srujan_adapter.py)
│   │   ├── core/                # Settings & unified error envelope middleware
│   │   ├── db/                  # SQLite WAL engine + ORM tables (telemetry, incidents, priorities, sync)
│   │   ├── routers/             # All /api/* endpoints + Swagger (/docs) & OpenAPI (/openapi.json)
│   │   ├── schemas/             # Strict Pydantic v2 contracts with UTC ISO-8601 validation
│   │   └── services/            # Sync engine, topology, telemetry, incidents, analytics, seed
│   └── tests/                   # Automated pytest suite
├── frontend/                    # Next.js 16 + TypeScript + Tailwind v4 Dashboard
│   └── src/
│       ├── app/                 # App Router shell & layout
│       ├── components/          # 8 dashboard modules (Overview, Monitoring, Map, Incidents, Priority, Repairs, Analytics, System)
│       ├── lib/                 # Typed API client, IndexedDB offline store, auto-reconnect SyncManager
│       ├── styles/tokens.css    # Centralized deep-navy/cyan theme tokens for 1:1 landing page alignment
│       └── types/api.ts         # TypeScript contract mirrors
└── docs/
    └── integration-contract.md  # Coordinated JSON schemas, timestamps, and error format for Srujan
```

---

## Key Features Implemented

### 1. FastAPI Backend & APIs
- `GET /api/health` — API health, SQLite WAL status, active data adapter (`mock_adapter` vs `srujan_engine`), connectivity mode, and pending sync queue count.
- `GET /api/wards` — Municipal ward demographics, vulnerability index, critical facility counts, and GeoJSON boundaries.
- `GET /api/sensors` — Pipeline nodes, pipe connections, node sensor status, and latest telemetry snapshot.
- `GET /api/readings` — Chronological flow (`L/s`) and pressure (`bar`) readings ordered `(observed_at DESC, sequence_no DESC)`, with ward and abnormal-only filters.
- `GET /api/incidents` & `GET /api/incidents/{id}` — Suspected leak incidents joined with ward metadata, duration, priority score, timeline history, and advisory crew matches.
- `GET /api/priorities` — Equity-based priority rankings, component breakdowns, rationale, and strategy comparisons consumed verbatim from Srujan's documented schema (no conflicting backend scoring formulas).
- `GET /api/recommendations` — Advisory-only repair-team matches (`advisory_only: true`, skill match, availability, distance, ETA).
- `GET /api/analytics` — Time-series flow/pressure trends, ward severity breakdowns, benchmark comparisons, and estimated water-loss metrics across `6h`, `24h`, and `7d`.
- `POST /api/sync` & `GET /api/sync/status` — Idempotent offline-first push/pull/replay reconciliation.

Interactive API documentation is served automatically at `http://127.0.0.1:8000/docs` (Swagger UI) and `http://127.0.0.1:8000/redoc`.

### 2. SQLite & Dual-Layer Offline-First Synchronization
- **SQLite WAL Mode + Foreign Keys:** Configured in [database.py](backend/app/db/database.py).
- **Duplicate Event Prevention:** `sync_inbox_dedup` enforces unique `event_id` and `idempotency_key` with payload hash verification (`IDEMPOTENCY_CONFLICT` detection on tampered keys).
- **Timestamp-Based Ordering:** All events enforce UTC ISO-8601 (`Z`) timestamps and `sequence_no` tie-breakers; stale replay events cannot overwrite newer `last_seen_at` node markers.
- **SQLite Outbox + Browser IndexedDB Buffer:** Events received during `simulated_offline` mode buffer in `sync_outbox`; client actions while disconnected buffer in browser IndexedDB (`aquasentinel_offline_v1`) and flush automatically via `POST /api/sync` when connectivity returns.

### 3. AquaSentinel Intelligence Dashboard
- **Visual System:** Deep navy (`#050b18`), dark blue surfaces (`#0b1730`), cyan (`#00d4ff`) and electric-blue (`#2563eb`) tokens centralized in `frontend/src/styles/tokens.css` for 1:1 alignment with Srujan's landing page.
- **All 8 Modules:** Overview KPIs, Live Monitoring stream, Interactive Leaflet Pipeline Map (with offline vector grid fallback), Incident Management + modal dossier, Equity Priority Analysis, Advisory Repair Recommendations, Recharts Analytics, and System Status diagnostics.

---

## Local Setup & Run Instructions

### Prerequisites
- Python **3.11 – 3.13** (`py -3.13` recommended on Windows for prebuilt wheels)
- Node.js **20+** & `npm`

### 1. Start the FastAPI Backend (`http://127.0.0.1:8000`)

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Database Migrations (Alembic)

AquaSentinel manages SQLite WAL schema revisions with Alembic (`backend/alembic.ini`, `backend/alembic/env.py`, and `backend/alembic/versions/`). FastAPI startup also invokes `init_db()` -> `run_migrations()` automatically.

```powershell
cd backend

# Upgrade a fresh or pre-existing SQLite database cleanly without dropping rows
.\.venv\Scripts\python.exe -m alembic upgrade head

# Inspect current revision and migration history
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic history

# Verify ORM models (app/db/models.py) match the latest migration
.\.venv\Scripts\python.exe -m alembic check

# Create a new migration after editing backend/app/db/models.py
.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "describe_change"

# Target a custom SQLite path if needed
.\.venv\Scripts\python.exe -m alembic -x db_url=sqlite:///data/custom.db upgrade head
```

> **Existing pre-Alembic databases:** Running `alembic upgrade head` against an existing `aquasentinel.db` created prior to Alembic safely creates only missing tables/indexes, preserves all existing records, and stamps `alembic_version` at `0001_initial_schema` (you may also run `alembic stamp 0001_initial_schema` manually).

### 2. Run Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 3. Start the Next.js Dashboard (`http://localhost:3000`)

> On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd` and `npx.cmd`.

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000` in your browser. Optional frontend env override (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

---

## Integrating Srujan's Simulation & Intelligence Engine

See [docs/integration-contract.md](docs/integration-contract.md) for full JSON schemas.

- **Temporary Mock Mode:** By default, `AQUASENTINEL_DATA_SOURCE=mock_adapter` populates deterministic baseline data tagged `data_source: "mock_adapter"` (clearly displayed in the dashboard header).
- **Live Integration Options:**
  1. **Push Mode:** Srujan's simulation posts telemetry, incident updates, and priority outputs directly to `POST /api/sync`.
  2. **Pull Mode:** Set `AQUASENTINEL_DATA_SOURCE=srujan_engine` and `AQUASENTINEL_SRUJAN_ENGINE_URL=http://127.0.0.1:<port>` in `backend/.env`.
- **Visual Theme Alignment:** Update CSS custom properties in `frontend/src/styles/tokens.css` to match Srujan's landing page exact hex/font tokens without touching component code.

---

## Srujan Simulation, Intelligence Engine & Landing Page (`feature/srujan-simulation-landing`)

> **Synthetic Data Notice:** All topologies, wards, populations, critical facilities, and telemetry readings produced by `backend/aquasentinel` are **software-generated synthetic simulations** and do **not** represent an actual Bengaluru municipal water network.

### Added Modules
- **`backend/aquasentinel/`**:
  - `simulation.py`: WNTR/EPANET 3-ward virtual water distribution network (`12` starter nodes scaling to `45` nodes), mixed pipe materials (`Cast Iron`, `Ductile Iron`, `HDPE`, `PVC`), pipe ages, leaks, valve controls, demand shifts, and seeded sensor noise.
  - `detection.py`: Expected vs. observed pressure/flow comparison, nodal mass-balance residuals, persistence checks (`suspected` vs. `confirmed`), sensor confidence, valve/demand filtering, and explainable alert reasons.
  - `prioritization.py`: Configurable $\text{Score} = 100 \times (0.35R + 0.35I + 0.20W + 0.10D)$ with hospital/school impact, people served, score breakdown, and repair recommendations.
  - `benchmark.py`: Compares `FIFO`, `Largest-Leak-First`, and `AquaSentinel` equity-aware dispatch.
  - `api.py`: Exposes `/api/v1/*` intelligence endpoints plus `/snapshot` for Suchin's `SrujanEngineAdapter`.
- **`backend/scripts/run_benchmarks.py`** & **`backend/tests/test_aquasentinel.py`**: End-to-end CLI benchmark runner and pytest suite.
- **`frontend/src/app/page.tsx`** & **`frontend/src/app/dashboard/page.tsx`**: Animated AquaSentinel landing page at `/` linking directly to Suchin's full operations dashboard at `/dashboard`.

### Detection Results (Simulated Data)

> All metrics below are generated from **software-simulated data** (`backend/scripts/evaluate_detection.py`) across **30 seeds** per noise level using the **same three fixed leak locations** (`multi_ward_crisis` scenario).

| Sensor Noise Level | Seeds | Leak Locations | Precision | Recall |
| --- | --- | --- | --- | --- |
| `0.02` | 30 | Same 3 fixed locations (simulated) | 100% | 100% |
| `0.05` | 30 | Same 3 fixed locations (simulated) | 95.7% | 100% |
| `0.10` | 30 | Same 3 fixed locations (simulated) | 91.8% | 100% |

### Run Srujan's Simulation Engine (`http://127.0.0.1:8001`)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn aquasentinel.api:app --host 127.0.0.1 --port 8001 --reload
```

Run end-to-end simulation & benchmarks:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\run_benchmarks.py
```

To connect Suchin's backend (`:8000`) directly to Srujan's live WNTR engine (`:8001`):
```env
AQUASENTINEL_DATA_SOURCE=srujan_engine
AQUASENTINEL_SRUJAN_ENGINE_URL=http://127.0.0.1:8001
```

