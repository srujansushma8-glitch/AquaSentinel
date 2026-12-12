"use client";

import Link from "next/link";
import {
  ArrowRight,
  Broadcast,
  Cpu,
  Database,
  HardDrives,
  Layout,
  Pulse,
  Scales,
  Stack,
} from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const PIPELINE_STAGES = [
  {
    title: "WNTR / EPANET Simulation",
    detail: "12 to 45 node 3 ward hydraulic physics",
    tech: "Python · WNTR",
    icon: Database,
    color: "#1E90FF",
  },
  {
    title: "Sensor Data Stream",
    detail: "Seeded pressure, flow and health JSON",
    tech: "NumPy · Pandas",
    icon: Broadcast,
    color: "#00D4FF",
  },
  {
    title: "Anomaly Detection",
    detail: "Residuals, Z score and valve filtering",
    tech: "Explainable Rules",
    icon: Pulse,
    color: "#FF5A5F",
  },
  {
    title: "FastAPI Backend",
    detail: "Versioned REST endpoints and snapshot adapter",
    tech: "FastAPI · Pydantic",
    icon: Stack,
    color: "#1E90FF",
  },
  {
    title: "SQLite Offline Buffer",
    detail: "WAL persistence and IndexedDB replay",
    tech: "SQLAlchemy · WAL",
    icon: HardDrives,
    color: "#22C55E",
  },
  {
    title: "Equity Prioritization",
    detail: "0.35R + 0.35I + 0.20W + 0.10D scorer",
    tech: "FIFO Benchmarks",
    icon: Scales,
    color: "#F5A524",
  },
  {
    title: "Interactive Dashboard",
    detail: "Google Maps, Recharts and crew triage",
    tech: "Next.js 16 · React",
    icon: Layout,
    color: "#00D4FF",
  },
];

export function ArchitectureSection() {
  return (
    <section id="technology" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-[680px] space-y-3">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Cpu className="w-4 h-4" weight="duotone" />
              <span>Technology Architecture</span>
            </div>
            <h2 className="heading-3 text-white">
              End to end data flow from hydraulic solver to operator console
            </h2>
          </div>

          <Link
            href="/technology"
            className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white motion-aqua-hover shrink-0"
          >
            <span>Inspect API contracts</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <SectionReveal>
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 items-stretch">
              {PIPELINE_STAGES.map((stage, idx) => {
                const Icon = stage.icon;
                return (
                  <article
                    key={stage.title}
                    className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-4 flex flex-col justify-between gap-4 motion-aqua-hover"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-9 h-9 rounded-lg bg-[#13213A] border border-[#1E90FF]/30 flex items-center justify-center">
                          <Icon
                            className="w-5 h-5"
                            style={{ color: stage.color }}
                            weight="duotone"
                          />
                        </div>
                        <span className="caption-4 font-mono text-slate-400">
                          0{idx + 1}
                        </span>
                      </div>

                      <div>
                        <h3 className="title-4 text-white">{stage.title}</h3>
                        <p className="caption-5 text-slate-300 mt-1">
                          {stage.detail}
                        </p>
                      </div>
                    </div>

                    <span className="inline-block rounded-lg bg-[#13213A] border border-[#1E90FF]/20 px-2 py-1 caption-5 font-mono text-[#00D4FF] text-center">
                      {stage.tech}
                    </span>
                  </article>
                );
              })}
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
