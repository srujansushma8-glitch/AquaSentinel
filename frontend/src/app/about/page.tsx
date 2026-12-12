import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const UTILITY_CHALLENGES = [
  {
    code: "CHALLENGE 01",
    title: "Subsurface losses stay hidden below pavement",
    summary:
      "Municipal feeder pipes run beneath paved urban roads where gradual joint seepage does not flood the surface for days while upstream pumps quietly lose head pressure.",
    impact: "Delayed detection turns seal wear into emergency road excavation.",
  },
  {
    code: "CHALLENGE 02",
    title: "Volume-first triage ignores clinics and schools",
    summary:
      "Sorting dispatch strictly by liters spilled prioritizes high-flow trunk breaks even when they sit in low-occupancy zones, leaving residential and hospital feeders dry.",
    impact: "Critical institutions face prolonged pressure drops without warning.",
  },
  {
    code: "CHALLENGE 03",
    title: "Utility portals fail in poor cellular zones",
    summary:
      "Cloud-dependent dashboards drop crew status updates inside trenches or congested corridors unless the browser buffers mutations locally.",
    impact: "Offline-first capture preserves repair accountability in every ward.",
  },
];

const CHARTER_METRICS = [
  { label: "Virtual Topology Scale", value: "12 to 45 Nodes", note: "Expanded across 3 simulated wards" },
  { label: "Reproducible Simulation", value: "Fixed Seed RNG", note: "Deterministic diurnal demand waves" },
  { label: "Priority Weight Split", value: "35 · 35 · 20 · 10", note: "Reliability, Impact, Loss, Duration" },
  { label: "Sync Journal Mode", value: "SQLite WAL + IDB", note: "Idempotent offline replay ledger" },
];

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B]">
      <Navbar />

      <main id="main-content" className="pt-12 pb-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
          {/* Top Editorial Manifesto */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1675D1]">
                  Mission &amp; Urban Water Context
                </span>
                <span className="h-[1px] w-14 bg-[#B8D4EE]" aria-hidden="true" />
              </div>
              <h1 className="font-serif-display text-3xl sm:text-5xl font-bold leading-tight text-[#06264B]">
                Building fairer water infrastructure triage through simulation
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#334E68]">
                AquaSentinel started from one observation during municipal leak
                studies: knowing water is missing is not enough. Utilities need
                to know how reliable the signal is, which neighborhood institutions
                depend on that feeder, and how crews act when connectivity drops.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/login?next=%2Fimpact"
                  className="rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  Open Equity Explorer
                </Link>
                <Link
                  href="/technology"
                  className="rounded-lg bg-white hover:bg-[#EAF4FC] border border-[#DCE7F4] px-5 py-2.5 text-sm font-medium text-[#06264B] transition-colors"
                >
                  Inspect Simulation Engine
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-white border border-[#DCE7F4] p-3 space-y-3 shadow-[0_14px_36px_rgba(6,38,75,0.08)]">
              <div className="overflow-hidden rounded-xl border border-[#DCE7F4]">
                <img
                  src="/images/underground-pipeline-trench.jpg"
                  alt="Excavated urban trench exposing an underground municipal ductile-iron water pipe and gate valve"
                  className="w-full h-[300px] sm:h-[360px] object-cover"
                />
              </div>
              <div className="rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="text-xs font-mono font-semibold text-[#1675D1]">
                  Subsurface Water Infrastructure
                </span>
                <span className="text-xs font-mono text-[#334E68]">
                  DEMO / SIMULATED · Sample Ward
                </span>
              </div>
            </div>
          </section>

          {/* Quantitative Simulation Charter Strip */}
          <section aria-label="Simulation benchmarks">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CHARTER_METRICS.map((m) => (
                <article
                  key={m.label}
                  className="rounded-2xl bg-[#06264B] text-white border border-[#031A35] p-6 space-y-2 shadow-[0_12px_28px_rgba(6,38,75,0.14)]"
                >
                  <p className="text-xs text-slate-300">{m.label}</p>
                  <p className="text-xl font-bold font-mono text-[#56B8F5]">{m.value}</p>
                  <p className="text-xs text-slate-300">{m.note}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Water Infrastructure Visual Pillars */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="rounded-2xl bg-white border border-[#DCE7F4] p-4 space-y-3 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="overflow-hidden rounded-xl border border-[#DCE7F4]">
                <img
                  src="/images/industrial-pipeline.jpg"
                  alt="Municipal water pumping and valve manifold infrastructure"
                  className="w-full h-56 object-cover"
                />
              </div>
              <h2 className="text-lg font-bold text-[#06264B]">Pumping &amp; Valve Monitoring</h2>
              <p className="text-sm text-[#334E68]">
                Scheduled pump and gate-valve shifts are modeled directly so
                normal operational changes are filtered from suspected leak alerts.
              </p>
            </article>
            <article className="rounded-2xl bg-white border border-[#DCE7F4] p-4 space-y-3 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="overflow-hidden rounded-xl border border-[#DCE7F4]">
                <img
                  src="/images/water-treatment-plant.jpg"
                  alt="Aerial view of municipal drinking water treatment clarifier basins"
                  className="w-full h-56 object-cover"
                />
              </div>
              <h2 className="text-lg font-bold text-[#06264B]">Water Treatment to Tap Protection</h2>
              <p className="text-sm text-[#334E68]">
                Reduces preventable loss of treated municipal drinking water across
                simulated distribution wards before supply reaches critical facilities.
              </p>
            </article>
          </section>

          {/* Three Structural Gaps */}
          <section className="space-y-6">
            <div className="max-w-[680px] space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest text-[#1675D1]">
                Why Traditional Detection Falls Short
              </p>
              <h2 className="font-serif-display text-3xl font-bold text-[#06264B]">
                Three systemic blind spots solved by AquaSentinel
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {UTILITY_CHALLENGES.map((ch) => (
                <article
                  key={ch.code}
                  className="rounded-2xl bg-white border border-[#DCE7F4] p-6 flex flex-col justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
                >
                  <div className="space-y-3">
                    <span className="text-xs font-mono font-semibold text-[#1675D1] block">
                      {ch.code}
                    </span>
                    <h3 className="text-base font-bold text-[#06264B]">{ch.title}</h3>
                    <p className="text-sm text-[#334E68]">{ch.summary}</p>
                  </div>
                  <div className="rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] p-3">
                    <span className="text-[11px] font-semibold text-[#1675D1] block">
                      Engineering Outcome
                    </span>
                    <p className="text-xs text-[#06264B] mt-1">{ch.impact}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <FinalCtaSection />
    </div>
  );
}
