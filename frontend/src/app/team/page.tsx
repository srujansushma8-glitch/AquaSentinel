import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const TEAM_MEMBERS = [
  {
    initials: "SR",
    name: "Srujan",
    title: "Hydraulic Simulation, Leak Engine & Frontend Experience Lead",
    ownership: [
      "Water network simulation from 12 to 45 virtual nodes across three wards",
      "Residual leak detection engine with valve and demand change filtering",
      "Equity aware prioritization formula and FIFO benchmark suite",
      "Animated landing architecture, Google Maps layer, and role login design",
    ],
    stack: ["Python", "WNTR / EPANET", "NumPy", "Pandas", "Next.js", "Framer Motion"],
    branch: "feature/srujan_simulation_landing",
  },
  {
    initials: "SU",
    name: "Suchin",
    title: "Operations FastAPI Backend, Offline Sync & Dashboard Architect",
    ownership: [
      "FastAPI REST architecture with SQLAlchemy ORM and SQLite WAL journal",
      "Offline IndexedDB queue replay and idempotent incident event syncing",
      "Command dashboard operational panels and incident dossier views",
      "SimulationAdapter API boundary connecting simulation streams cleanly",
    ],
    stack: ["FastAPI", "SQLAlchemy", "SQLite WAL", "TypeScript", "Leaflet", "IndexedDB"],
    branch: "feature/suchin_backend_dashboard",
  },
];

const WORKSTREAMS = [
  { area: "Hydraulic Simulation Core", owner: "Srujan", boundary: "backend/aquasentinel/" },
  { area: "Operations API & Persistence", owner: "Suchin", boundary: "backend/app/" },
  { area: "Equity Benchmarks & Tests", owner: "Srujan", boundary: "backend/tests/test_aquasentinel.py" },
  { area: "RBAC Ledger & Login System", owner: "Shared Integration", boundary: "backend/app/routers/auth.py" },
  { area: "Public Web & Spatial UI", owner: "Srujan", boundary: "frontend/src/components/" },
  { area: "Offline Sync Manager", owner: "Suchin", boundary: "frontend/src/lib/sync-manager.tsx" },
];

export default function TeamPage() {
  return (
    <div className="min-h-dvh bg-[#0B1220] text-white">
      <Navbar />

      <main id="main-content" className="pt-28 pb-16">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-14">
          <section className="max-w-[680px] space-y-4">
            <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              Engineering Collaboration
            </p>
            <h1 className="heading-2 text-white">
              Two parallel tracks joined by explicit data contracts
            </h1>
            <p className="body-3 text-slate-300">
              Clear separation of hydraulic simulation, operations storage, and
              human centered UI lets both contributors iterate rapidly without breaking
              shared routes.
            </p>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {TEAM_MEMBERS.map((m) => (
              <article
                key={m.name}
                className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#0F1A2E] border border-[#00D4FF]/45 flex items-center justify-center font-mono heading-6 text-[#00D4FF]">
                      {m.initials}
                    </div>
                    <div>
                      <h2 className="heading-5 text-white">{m.name}</h2>
                      <p className="body-5 text-[#00D4FF]">{m.title}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {m.stack.map((tech) => (
                      <span
                        key={tech}
                        className="caption-4 font-mono rounded-full bg-[#0F1A2E] border border-[#1E90FF]/30 px-3 py-1 text-slate-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <ul className="space-y-3 body-6 text-slate-300">
                    {m.ownership.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 px-4 py-3 caption-4 font-mono text-slate-400">
                  Ownership track: {m.branch}
                </div>
              </article>
            ))}
          </section>

          {/* Module Ownership Boundary Matrix */}
          <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="heading-5 text-white">Repository Boundary Matrix</h2>
              <Link
                href="/dashboard"
                className="rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-sm text-white"
              >
                Open Live System
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {WORKSTREAMS.map((w) => (
                <div
                  key={w.area}
                  className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-4 space-y-2"
                >
                  <p className="title-4 text-white">{w.area}</p>
                  <p className="caption-3 text-[#00D4FF]">Lead: {w.owner}</p>
                  <code className="caption-5 font-mono text-slate-400 block">
                    {w.boundary}
                  </code>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <FinalCtaSection />
    </div>
  );
}
