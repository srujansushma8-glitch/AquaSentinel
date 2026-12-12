# AquaSentinel

Software-based municipal water infrastructure intelligence platform.

## Workspace Layout

- `backend/` — FastAPI REST API, SQLite (WAL) persistence, offline-first sync engine, and Srujan integration adapter (`Suchin Gowda`).
- `frontend/` — Next.js, TypeScript, Tailwind CSS, Leaflet interactive pipeline map, Recharts analytics, and browser offline cache/sync manager (`Suchin Gowda`).
- `docs/` — Integration contract, API specifications, and synchronization architecture (`docs/integration-contract.md`).

> **Note:** Srujan's simulation engine and landing page directories remain separate and unmodified when merged into the repository. Setup and verification instructions will be finalized in Phase 5.
