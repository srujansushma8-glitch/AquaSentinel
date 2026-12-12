import { Navbar } from "@/components/Navbar";
import { ArchitectureSection } from "@/components/ArchitectureSection";
import { DashboardPreviewSection } from "@/components/DashboardPreviewSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const ENDPOINTS = [
  { method: "GET", path: "/api/v1/health", desc: "Simulation engine health & synthetic disclaimer" },
  { method: "POST", path: "/api/v1/simulation/run", desc: "Deterministic WNTR/EPANET simulation (12 → 45 nodes)" },
  { method: "POST", path: "/api/v1/detection/analyze", desc: "Residual leak detection + valve/demand filtering" },
  { method: "POST", path: "/api/v1/prioritization/rank", desc: "Configurable 0.35R + 0.35I + 0.20W + 0.10D scoring" },
  { method: "POST", path: "/api/v1/benchmarks/compare", desc: "FIFO vs Largest-Leak-First vs AquaSentinel comparison" },
  { method: "GET", path: "/snapshot", desc: "Adapter feed for SQLite WAL backend hydration" },
];

export default function TechnologyPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-white">
      <Navbar />
      <main className="pt-20">
        <ArchitectureSection />
        <section className="py-12 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-white mb-4">
              Documented Intelligence &amp; Adapter Endpoints
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ENDPOINTS.map((ep) => (
                <div
                  key={ep.path}
                  className="rounded-xl bg-[#0B1220] border border-sky-400/15 p-3.5 flex items-start gap-3 text-xs"
                >
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#1E90FF]/20 text-[#00D4FF]">
                    {ep.method}
                  </span>
                  <div>
                    <code className="font-mono text-white font-semibold">{ep.path}</code>
                    <p className="text-slate-400 mt-1">{ep.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <DashboardPreviewSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
