import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const SYSTEM_LAYERS = [
  {
    layer: "Layer 01 · Hydraulic Twin",
    stack: "Python · WNTR · EPANET · NumPy · Pandas",
    details:
      "Simulates 12 to 45 virtual pipe junctions across 3 simulated wards with configurable random seeds, pipe material aging, leak bursts, and valve throttling.",
  },
  {
    layer: "Layer 02 · Intelligence & RBAC API",
    stack: "FastAPI · Pydantic · SQLAlchemy · SQLite WAL",
    details:
      "Enforces PBKDF2 SHA 256 session auth, ward level isolation, residual leak analysis, equity scoring, and idempotent offline batch synchronization.",
  },
  {
    layer: "Layer 03 · Interactive Client",
    stack: "Next.js 16 · React 19 · Google Maps · Recharts · IndexedDB",
    details:
      "Presents dark dark navy telemetry UI, Google Maps plus Leaflet fallback topology, offline outbox replay, and role tailored workspaces.",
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
    <div className="min-h-dvh bg-[#0B1220] text-white">
      <Navbar />

      <main id="main-content" className="pt-28 pb-16">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-14">
          <section className="max-w-[680px] space-y-4">
            <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              System Blueprint &amp; Contracts
            </p>
            <h1 className="heading-2 text-white">
              Three decoupled layers from physical solver to offline browser ledger
            </h1>
            <p className="body-3 text-slate-300">
              Inspect how AquaSentinel bridges deterministic WNTR hydraulic physics
              with transactional FastAPI security and resilient client caching.
            </p>
          </section>

          {/* 3 Layer Architecture Matrix */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SYSTEM_LAYERS.map((item) => (
              <article
                key={item.layer}
                className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 space-y-4"
              >
                <span className="caption-3 font-mono text-[#00D4FF] block">
                  {item.layer}
                </span>
                <h2 className="title-2 text-white">{item.stack}</h2>
                <p className="body-6 text-slate-300">{item.details}</p>
              </article>
            ))}
          </section>

          {/* REST Contract Table */}
          <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="heading-5 text-white">
                  REST &amp; Offline Adapter Reference
                </h2>
                <p className="caption-2 text-slate-400 mt-1">
                  Enforced via Pydantic schemas, UTC timestamps, and RBAC dependencies
                </p>
              </div>
              <Link
                href="/sensors"
                className="rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-sm text-white"
              >
                Inspect Live Telemetry
              </Link>
            </div>

            <div className="responsive-table-wrap rounded-xl border border-[#1E90FF]/20">
              <table className="responsive-table text-left">
                <thead>
                  <tr className="caption-3 font-mono text-[#00D4FF] border-b border-[#1E90FF]/20">
                    <th className="p-4">Method</th>
                    <th className="p-4">Endpoint</th>
                    <th className="p-4">Access Scope</th>
                    <th className="p-4">Responsibility</th>
                  </tr>
                </thead>
                <tbody className="caption-2 text-slate-300">
                  {API_CONTRACT.map((ep) => (
                    <tr
                      key={ep.path}
                      className="border-t border-[#1E90FF]/15 bg-[#0F1A2E]"
                    >
                      <td data-label="Method" className="p-4 font-mono">
                        <span className="rounded-lg bg-[#13213A] border border-[#1E90FF]/35 px-2 py-1 caption-3 text-[#00D4FF]">
                          {ep.method}
                        </span>
                      </td>
                      <td data-label="Endpoint" className="p-4 font-mono text-white">
                        {ep.path}
                      </td>
                      <td data-label="Scope" className="p-4 font-mono text-slate-300">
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
