import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";
import { TaglineRevealSection } from "@/components/ui/AquaMotion";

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
    title: "Volume first triage ignores clinics and schools",
    summary:
      "Sorting dispatch strictly by liters spilled prioritizes high flow trunk breaks even when they sit in low occupancy zones, leaving residential and hospital feeders dry.",
    impact: "Critical institutions face prolonged pressure drops without warning.",
  },
  {
    code: "CHALLENGE 03",
    title: "Utility portals fail in poor cellular zones",
    summary:
      "Cloud dependent dashboards drop crew status updates inside trenches or congested corridors unless the browser buffers mutations locally.",
    impact: "Offline first capture preserves repair accountability in every ward.",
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
    <div className="min-h-dvh bg-[#0B1220] text-white">
      <Navbar />

      <main id="main-content" className="pt-28 pb-16">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-16">
          {/* Top Editorial Manifesto */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
                Mission &amp; Urban Water Context
              </p>
              <h1 className="heading-2 text-white max-w-[680px]">
                Building fairer water infrastructure triage through simulation
              </h1>
              <p className="body-3 text-slate-300 max-w-[680px]">
                AquaSentinel started from one observation during municipal leak
                studies: knowing water is missing is not enough. Utilities need
                to know how reliable the signal is, which neighborhood institutions
                depend on that feeder, and how crews act when connectivity drops.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/impact"
                  className="rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-3 button-sm text-white motion-aqua-hover"
                >
                  Open Equity Explorer
                </Link>
                <Link
                  href="/technology"
                  className="rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-3 button-sm text-slate-200 motion-aqua-hover"
                >
                  Inspect Simulation Engine
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-3 space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#1E90FF]/25">
                <img
                  src="/images/hero-bengaluru-cutaway.jpg"
                  alt="Urban road surface and subterranean municipal pipe cutaway"
                  className="w-full h-[320px] sm:h-[380px] object-cover object-[center_64%]"
                />
              </div>
              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 px-4 py-3 flex items-center justify-between gap-4">
                <span className="caption-3 font-mono text-[#00D4FF]">
                  Subsurface Digital Twin Reference
                </span>
                <span className="caption-4 font-mono text-slate-400">
                  Demo data / Simulated ward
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
                  className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 space-y-2"
                >
                  <p className="caption-4 text-slate-400">{m.label}</p>
                  <p className="heading-5 font-mono text-[#00D4FF]">{m.value}</p>
                  <p className="caption-5 text-slate-300">{m.note}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Three Structural Gaps */}
          <section className="space-y-8">
            <div className="max-w-[680px] space-y-2">
              <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
                Why Traditional Detection Falls Short
              </p>
              <h2 className="heading-3 text-white">
                Three systemic blind spots solved by AquaSentinel
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {UTILITY_CHALLENGES.map((ch) => (
                <article
                  key={ch.code}
                  className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <span className="caption-4 font-mono text-[#00D4FF] block">
                      {ch.code}
                    </span>
                    <h3 className="title-1 text-white">{ch.title}</h3>
                    <p className="body-6 text-slate-300">{ch.summary}</p>
                  </div>
                  <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                    <span className="caption-5 text-[#22C55E] block">
                      Engineering Outcome
                    </span>
                    <p className="caption-2 text-slate-200 mt-1">{ch.impact}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <TaglineRevealSection />
      <FinalCtaSection />
    </div>
  );
}
