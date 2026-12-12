"use client";

import { motion } from "framer-motion";
import { Cpu, Database, Layers, Server } from "lucide-react";

const LAYERS = [
  {
    layer: "Layer 01 • Hydraulic Digital Twin",
    title: "WNTR / EPANET Simulation Engine",
    icon: Database,
    items: [
      "12-node starter network scaling to 45 nodes across 3 simulated wards",
      "Mixed pipe ages (3–55 yrs) and materials (Cast Iron, Ductile Iron, HDPE, PVC)",
      "Deterministic random seeds for reproducible leaks, valves, demand shifts & noise",
    ],
    stack: ["Python", "WNTR / EPANET", "NumPy", "Pandas"],
  },
  {
    layer: "Layer 02 • Intelligence & Dispatch",
    title: "Detection, Equity & Benchmark Core",
    icon: Cpu,
    items: [
      "Expected vs. observed pressure & flow residuals with Z-score persistence checks",
      "Valve-throttling & ward demand-shift correlation filtering",
      "Configurable Score = 100 × (0.35R + 0.35I + 0.20W + 0.10D) & FIFO benchmarks",
    ],
    stack: ["FastAPI", "Pydantic", "Explainable Rules", "Pytest"],
  },
  {
    layer: "Layer 03 • Operator Experience",
    title: "Landing Showcase & Operations Dashboard",
    icon: Layers,
    items: [
      "Animated Next.js showcase with live telemetry fallback & SVG network topology",
      "Versioned REST API contract (/api/v1/pipeline/demo) powering Suchin's dashboard",
      "Shared navy/cyan design tokens and /dashboard route integration",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Framer Motion"],
  },
];

export function ArchitectureSection() {
  return (
    <section id="architecture" className="py-24 sm:py-28 bg-abyss relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mb-14"
        >
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-aqua-400 mb-3">
            <Server className="w-4 h-4" />
            Technology Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Modular intelligence from{" "}
            <span className="text-aqua-300">hydraulic solver to field UI.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {LAYERS.map((tier, idx) => {
            const Icon = tier.icon;
            return (
              <motion.div
                key={tier.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.1 }}
                className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-aqua-300">
                      {tier.layer}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-aqua-500/10 border border-aqua-400/25 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-aqua-300" />
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-4">
                    {tier.title}
                  </h3>

                  <ul className="space-y-3 text-sm text-slate-300 mb-6">
                    {tier.items.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-aqua-400 mt-2 shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-sky-400/15 flex flex-wrap gap-2">
                  {tier.stack.map((tech) => (
                    <span
                      key={tech}
                      className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-navy border border-sky-400/20 text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
