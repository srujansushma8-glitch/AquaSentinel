"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  HardDrive,
  LayoutDashboard,
  Radio,
  Scale,
  Server,
} from "lucide-react";

const PIPELINE_STAGES = [
  {
    title: "WNTR / EPANET Simulation",
    detail: "12 → 45 node 3-ward hydraulic physics",
    tech: "Python · WNTR",
    icon: Database,
    color: "#1E90FF",
  },
  {
    title: "Sensor Data Stream",
    detail: "Seeded pressure, flow & health JSON",
    tech: "NumPy · Pandas",
    icon: Radio,
    color: "#00D4FF",
  },
  {
    title: "Anomaly Detection",
    detail: "Residuals, Z-score & valve filtering",
    tech: "Explainable Rules",
    icon: Activity,
    color: "#FF5A5F",
  },
  {
    title: "FastAPI Backend",
    detail: "Versioned REST endpoints & /snapshot",
    tech: "FastAPI · Pydantic",
    icon: Server,
    color: "#1E90FF",
  },
  {
    title: "SQLite Offline Buffer",
    detail: "WAL persistence & IndexedDB replay",
    tech: "SQLAlchemy · WAL",
    icon: HardDrive,
    color: "#22C55E",
  },
  {
    title: "Equity Prioritization",
    detail: "0.35R + 0.35I + 0.20W + 0.10D scorer",
    tech: "FIFO Benchmarks",
    icon: Scale,
    color: "#F5A524",
  },
  {
    title: "Interactive Dashboard",
    detail: "Google Maps, Recharts & triage UI",
    tech: "Next.js 16 · React",
    icon: LayoutDashboard,
    color: "#00D4FF",
  },
];

export function ArchitectureSection() {
  return (
    <section
      id="technology"
      className="py-24 sm:py-28 bg-gradient-to-b from-[#0B1220] via-[#0B2A4A]/30 to-[#0B1220] relative overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
              <Cpu className="w-4 h-4" />
              Technology Architecture
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              End-to-end data pipeline from{" "}
              <span className="text-[#1E90FF]">hydraulic solver to operator console</span>
            </h2>
          </div>
          <Link
            href="/technology"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>Inspect Architecture &amp; API Contract</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* 7-Stage Connected Architecture Flow */}
        <div className="rounded-3xl bg-[#0F1D34]/75 border border-[#1E90FF]/25 p-6 sm:p-8 shadow-[0_20px_50px_rgba(2,8,20,0.6)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 items-stretch">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <motion.div
                  key={stage.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  className="relative flex flex-col justify-between rounded-2xl bg-[#0B1220]/90 border border-sky-400/20 hover:border-[#00D4FF]/55 p-4 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center border"
                        style={{
                          backgroundColor: `${stage.color}18`,
                          borderColor: `${stage.color}45`,
                        }}
                      >
                        <Icon className="w-4 h-4" style={{ color: stage.color }} />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug mb-1.5">
                      {stage.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-3">
                      {stage.detail}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-sky-400/10 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#00D4FF]">
                      {stage.tech}
                    </span>
                    {idx < PIPELINE_STAGES.length - 1 && (
                      <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[#1E90FF]" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
