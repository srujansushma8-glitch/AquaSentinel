import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const SYSTEM_LAYERS = [
  {
    layer: "Layer 01 · Python & WNTR/EPANET Simulation",
    stack: "Python · WNTR · EPANET · NumPy · Pandas",
    details:
      "Simulates 12 to 45 virtual pipe junctions across 3 sample wards with configurable random seeds, pipe material aging, leak bursts, and valve throttling (DEMO / SIMULATED).",
  },
  {
    layer: "Layer 02 · Anomaly Detection & Priority Scoring",
    stack: "Residual Engine · Equity Formula (0.35R+0.35I+0.20W+0.10D)",
    details:
      "Computes pressure/flow residuals, leak likelihood and sensor confidence, and human-impact priority scores across hospitals, schools, and residential communities.",
  },
  {
    layer: "Layer 03 · FastAPI Backend & SQLite Offline Sync",
    stack: "FastAPI · Pydantic · SQLAlchemy · SQLite WAL",
    details:
      "Enforces PBKDF2 SHA-256 session auth, ward-level RBAC isolation, SimulationAdapter integration, and idempotent offline batch synchronization.",
  },
  {
    layer: "Layer 04 · Next.js, React & GIS Visualization",
    stack: "Next.js 16 · React 19 · Google Maps · Leaflet · IndexedDB",
    details:
      "Presents clean municipal telemetry UI, interactive GIS pipeline mapping with Google Maps and Leaflet vector fallback, offline outbox replay, and role-tailored consoles.",
  },
];

const API_CONTRACT = [
  { method: "GET", path: "/api/v1/health", scope: "Public", desc: "Simulation engine health and deterministic seed verification" },
  { method: "POST", path: "/api/v1/simulation/run", scope: "Simulation", desc: "Execute reproducible 12 to 45 node hydraulic scenario" },
  { method: "POST", path: "/api/v1/detection/analyze", scope: "Simulation", desc: "Observed vs expected pressure and flow residual triage" },
  { method: "POST", path: "/api/v1/benchmarks/compare", scope: "Simulation", desc: "FIFO vs Largest Leak First vs AquaSentinel score curves" },
  { method: "POST", path: "/api/auth/login", scope: "Auth", desc: "Verify email or employee ID against PBKDF2 hash ledger" },
  { method: "GET", path: "/api/wards", scope: "RBAC", desc: "Return city wide wards or single ward assigned to Ward Engineer" },
  { method: "POST", path: "/api/incidents/{id}/approve", scope: "Engineer+", desc: "Approve repair plan dispatch with audit history entry" },
  { method: "POST", path: "/api/sync", scope: "Authenticated", desc: "Idempotent offline event flush stored safely in SQLite WAL" },
];

export default function TechnologyPage() {
  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B]">
      <Navbar />

      <main id="main-content" className="pt-12 pb-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <section className="max-w-[680px] space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1675D1]">
                System Blueprint &amp; Contracts
              </span>
              <span className="h-[1px] w-14 bg-[#B8D4EE]" aria-hidden="true" />
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold leading-tight text-[#06264B]">
              Four decoupled layers from physical solver to offline browser ledger
            </h1>
            <p className="text-sm sm:text-base text-[#334E68]">
              Inspect how AquaSentinel bridges deterministic WNTR hydraulic physics
              with transactional FastAPI security and resilient client caching.
            </p>
          </section>

          {/* 4 Layer Architecture Matrix */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {SYSTEM_LAYERS.map((item) => (
              <article
                key={item.layer}
                className="rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-3 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
              >
                <span className="text-xs font-mono font-semibold text-[#1675D1] block">
                  {item.layer}
                </span>
                <h2 className="text-base font-bold text-[#06264B]">{item.stack}</h2>
                <p className="text-xs sm:text-sm text-[#334E68]">{item.details}</p>
              </article>
            ))}
          </section>

          {/* REST Contract Table */}
          <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 sm:p-8 space-y-6 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#06264B]">
                  REST &amp; Offline Adapter Reference
                </h2>
                <p className="text-xs text-[#627D98] mt-1">
                  Enforced via Pydantic schemas, UTC timestamps, and RBAC dependencies
                </p>
              </div>
              <Link
                href="/login?next=%2Fsensors"
                className="rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                Inspect Live Telemetry
              </Link>
            </div>

            <div className="responsive-table-wrap rounded-xl border border-[#DCE7F4]">
              <table className="responsive-table text-left">
                <thead>
                  <tr className="text-xs font-mono text-[#06264B] bg-[#EAF4FC] border-b border-[#DCE7F4]">
                    <th className="p-4">Method</th>
                    <th className="p-4">Endpoint</th>
                    <th className="p-4">Access Scope</th>
                    <th className="p-4">Responsibility</th>
                  </tr>
                </thead>
                <tbody className="text-xs text-[#334E68]">
                  {API_CONTRACT.map((ep) => (
                    <tr
                      key={ep.path}
                      className="border-t border-[#EAF4FC] bg-white hover:bg-[#F4F7FA]"
                    >
                      <td data-label="Method" className="p-4 font-mono">
                        <span className="rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-2 py-1 text-xs font-semibold text-[#1675D1]">
                          {ep.method}
                        </span>
                      </td>
                      <td data-label="Endpoint" className="p-4 font-mono font-semibold text-[#06264B]">
                        {ep.path}
                      </td>
                      <td data-label="Scope" className="p-4 font-mono text-[#334E68]">
                        {ep.scope}
                      </td>
                      <td data-label="Purpose" className="p-4">
                        {ep.desc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <FinalCtaSection />
    </div>
  );
}
