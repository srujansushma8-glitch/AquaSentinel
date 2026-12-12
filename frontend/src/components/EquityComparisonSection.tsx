"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Factory, GraduationCap, Scale, Users } from "lucide-react";

const INCIDENT_COMPARISON = [
  {
    id: "INCIDENT A",
    title: "Large Leak • Low Human Impact",
    ward: "Ward 3 Industrial Belt (Simulated)",
    badge: "Volume-Only Rank #1",
    aquaRank: "AquaSentinel Rank #2",
    score: 66.9,
    lossLps: "41.1 L/s",
    residents: "1,896",
    hospitals: 0,
    schools: 0,
    highlight: false,
    icon: Factory,
    factors: [
      { label: "Reliability (0.35R)", value: 31.8, max: 35, color: "#1E90FF" },
      { label: "Human Impact (0.35I)", value: 5.2, max: 35, color: "#FF5A5F" },
      { label: "Water Loss (0.20W)", value: 20.0, max: 20, color: "#00D4FF" },
      { label: "Duration (0.10D)", value: 10.0, max: 10, color: "#F5A524" },
    ],
  },
  {
    id: "INCIDENT B",
    title: "Smaller Leak • Hospital & School Corridor",
    ward: "Ward 2 Central Corridor (Simulated)",
    badge: "Volume-Only Rank #2",
    aquaRank: "AquaSentinel Rank #1",
    score: 87.2,
    lossLps: "27.9 L/s",
    residents: "5,177",
    hospitals: 1,
    schools: 2,
    highlight: true,
    icon: Building2,
    factors: [
      { label: "Reliability (0.35R)", value: 29.8, max: 35, color: "#1E90FF" },
      { label: "Human Impact (0.35I)", value: 27.4, max: 35, color: "#FF5A5F" },
      { label: "Water Loss (0.20W)", value: 20.0, max: 20, color: "#00D4FF" },
      { label: "Duration (0.10D)", value: 10.0, max: 10, color: "#F5A524" },
    ],
  },
];

const STRATEGY_BENCHMARKS = [
  { name: "FIFO (First-In, First-Out)", hospitalMin: 540, delayHrs: 7.42, score: 51.9, barPct: 52 },
  { name: "Largest-Leak-First", hospitalMin: 360, delayHrs: 5.76, score: 56.9, barPct: 68 },
  { name: "AquaSentinel Equity Engine", hospitalMin: 180, delayHrs: 4.58, score: 61.5, barPct: 95, best: true },
];

export function EquityComparisonSection() {
  return (
    <section id="equity-impact" className="py-24 sm:py-28 bg-[#0B1220] relative">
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
              <Scale className="w-4 h-4" />
              Equity-Based Prioritization
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Why AquaSentinel does not rank solely by{" "}
              <span className="text-[#FF5A5F]">raw water volume</span>
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-2xl">
              Score = 100 × (0.35R + 0.35I + 0.20W + 0.10D). Compare two
              simulated leaks from our 45-node WNTR benchmark run:
            </p>
          </div>
          <Link
            href="/impact"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>Open Equity Impact Explorer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* Incident A vs Incident B Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {INCIDENT_COMPARISON.map((inc) => {
            const Icon = inc.icon;
            return (
              <motion.div
                key={inc.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5 }}
                className={`rounded-3xl p-6 sm:p-8 border ${
                  inc.highlight
                    ? "bg-[#0B2A4A]/55 border-[#00D4FF]/60 shadow-[0_0_36px_rgba(0,212,255,0.14)]"
                    : "bg-[#0F1D34]/80 border-[#1E90FF]/25"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                        inc.highlight
                          ? "bg-[#FF5A5F]/15 border-[#FF5A5F]/45 text-[#FF5A5F]"
                          : "bg-[#1E90FF]/15 border-[#1E90FF]/40 text-[#1E90FF]"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-mono text-[#00D4FF]">
                        {inc.id} • Demo data / Simulated ward
                      </span>
                      <h3 className="text-lg font-bold text-white">{inc.title}</h3>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      inc.highlight
                        ? "bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40"
                        : "bg-[#0B1220] text-slate-300 border border-sky-400/20"
                    }`}
                  >
                    {inc.aquaRank}
                  </span>
                </div>

                {/* Key Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-xs">
                  <div className="rounded-xl bg-[#0B1220]/85 p-3 border border-sky-400/15">
                    <span className="text-slate-400 block">Water Loss</span>
                    <span className="font-mono text-base font-bold text-white">{inc.lossLps}</span>
                  </div>
                  <div className="rounded-xl bg-[#0B1220]/85 p-3 border border-sky-400/15">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#00D4FF]" /> Residents
                    </span>
                    <span className="font-mono text-base font-bold text-white">{inc.residents}</span>
                  </div>
                  <div className="rounded-xl bg-[#0B1220]/85 p-3 border border-sky-400/15">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-[#FF5A5F]" /> Hospitals
                    </span>
                    <span className="font-mono text-base font-bold text-white">{inc.hospitals}</span>
                  </div>
                  <div className="rounded-xl bg-[#0B1220]/85 p-3 border border-sky-400/15">
                    <span className="text-slate-400 flex items-center gap-1">
                      <GraduationCap className="w-3 h-3 text-[#00D4FF]" /> Schools
                    </span>
                    <span className="font-mono text-base font-bold text-white">{inc.schools}</span>
                  </div>
                </div>

                {/* Score Breakdown Bars */}
                <div className="space-y-3 mb-5">
                  {inc.factors.map((f) => (
                    <div key={f.label}>
                      <div className="flex justify-between text-xs font-mono mb-1">
                        <span className="text-slate-300">{f.label}</span>
                        <span className="text-white font-semibold">
                          {f.value.toFixed(1)} / {f.max}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#0B1220] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${(f.value / f.max) * 100}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: f.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-sky-400/15 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">{inc.badge}</span>
                  <div className="font-mono">
                    <span className="text-xs text-slate-400 mr-2">Total Priority:</span>
                    <span
                      className={`text-2xl font-extrabold ${
                        inc.highlight ? "text-[#00D4FF]" : "text-white"
                      }`}
                    >
                      {inc.score}
                    </span>
                    <span className="text-xs text-slate-400"> / 100</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Benchmark Outcome Comparison Bar */}
        <div className="rounded-3xl bg-[#0F1D34]/80 border border-[#1E90FF]/25 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">
                Dispatch Strategy Benchmarks (45-Node Simulated Crisis)
              </h3>
              <p className="text-xs text-slate-400">
                AquaSentinel reduces hospital &amp; school exposure by 66.7% vs. FIFO and cuts population-weighted delay by 38.3%.
              </p>
            </div>
            <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#0B1220] border border-[#22C55E]/40 text-[#22C55E]">
              -66.7% Hospital Exposure
            </span>
          </div>

          <div className="space-y-4">
            {STRATEGY_BENCHMARKS.map((row) => (
              <div
                key={row.name}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-2xl bg-[#0B1220]/75 border border-sky-400/10 p-4"
              >
                <div className="md:col-span-4">
                  <p className={`text-sm font-bold ${row.best ? "text-[#00D4FF]" : "text-white"}`}>
                    {row.name}
                  </p>
                  <p className="text-xs text-slate-400 font-mono">
                    Pop. Delay: {row.delayHrs} hrs • Hospital Exposure: {row.hospitalMin} min
                  </p>
                </div>
                <div className="md:col-span-6">
                  <div className="h-3 rounded-full bg-[#0E1A2E] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.barPct}%`,
                        background: row.best
                          ? "linear-gradient(90deg, #1E90FF, #00D4FF)"
                          : "#475569",
                      }}
                    />
                  </div>
                </div>
                <div className="md:col-span-2 text-right font-mono text-sm font-bold text-white">
                  {row.score} / 100
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
