"use client";

import Link from "next/link";
import {
  ArrowRight,
  Buildings,
  Factory,
  GraduationCap,
  Scales,
  Users,
} from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const INCIDENT_COMPARISON = [
  {
    id: "INCIDENT A",
    title: "Large leak with low community exposure",
    ward: "Ward 3 Industrial Belt · Simulated",
    badge: "Volume Only Rank #1",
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
    title: "Moderate leak serving hospital and schools",
    ward: "Ward 2 Central Corridor · Simulated",
    badge: "Volume Only Rank #2",
    aquaRank: "AquaSentinel Rank #1",
    score: 87.2,
    lossLps: "27.9 L/s",
    residents: "5,177",
    hospitals: 1,
    schools: 2,
    highlight: true,
    icon: Buildings,
    factors: [
      { label: "Reliability (0.35R)", value: 29.8, max: 35, color: "#1E90FF" },
      { label: "Human Impact (0.35I)", value: 27.4, max: 35, color: "#FF5A5F" },
      { label: "Water Loss (0.20W)", value: 20.0, max: 20, color: "#00D4FF" },
      { label: "Duration (0.10D)", value: 10.0, max: 10, color: "#F5A524" },
    ],
  },
];

const STRATEGY_BENCHMARKS = [
  {
    name: "FIFO Dispatch",
    hospitalMin: 540,
    delayHrs: 7.42,
    score: 51.9,
    barPct: 52,
    best: false,
  },
  {
    name: "Largest Leak First",
    hospitalMin: 360,
    delayHrs: 5.76,
    score: 56.9,
    barPct: 68,
    best: false,
  },
  {
    name: "AquaSentinel Equity Engine",
    hospitalMin: 180,
    delayHrs: 4.58,
    score: 61.5,
    barPct: 95,
    best: true,
  },
];

export function EquityComparisonSection() {
  return (
    <section id="equity-impact" className="py-24 bg-[#0F1A2E]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-[680px] space-y-3">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Scales className="w-4 h-4" weight="duotone" />
              <span>Equity Based Prioritization</span>
            </div>
            <h2 className="heading-3 text-white">
              Why AquaSentinel does not sort repairs strictly by lost water volume
            </h2>
            <p className="body-3 text-slate-300">
              Score equals 100 times (0.35R plus 0.35I plus 0.20W plus 0.10D).
              Compare two simulated incidents from our 45 node WNTR benchmark run.
            </p>
          </div>

          <Link
            href="/impact"
            className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white motion-aqua-hover shrink-0"
          >
            <span>Open equity impact explorer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {INCIDENT_COMPARISON.map((inc) => {
            const Icon = inc.icon;
            return (
              <SectionReveal key={inc.id}>
                <article
                  className={`h-full rounded-2xl p-6 border flex flex-col justify-between gap-6 ${
                    inc.highlight
                      ? "bg-[#172845] border-[#00D4FF]"
                      : "bg-[#13213A] border-[#1E90FF]/25"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center">
                          <Icon
                            className="w-5 h-5"
                            style={{ color: inc.highlight ? "#FF5A5F" : "#1E90FF" }}
                            weight="duotone"
                          />
                        </div>
                        <div>
                          <span className="caption-4 font-mono text-[#00D4FF] block">
                            {inc.id} · Demo data / Simulated ward
                          </span>
                          <h3 className="title-2 text-white">{inc.title}</h3>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="caption-5 text-slate-400 block">
                          Equity Score
                        </span>
                        <span className="heading-4 font-mono text-white tabular-nums">
                          {inc.score}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="caption-4 font-mono rounded-full bg-[#0F1A2E] border border-[#1E90FF]/25 px-3 py-1 text-slate-300">
                        {inc.badge}
                      </span>
                      <span
                        className={`caption-3 font-mono rounded-full px-3 py-1 border ${
                          inc.highlight
                            ? "bg-[#0B1220] border-[#00D4FF] text-[#00D4FF]"
                            : "bg-[#0F1A2E] border-[#1E90FF]/25 text-slate-300"
                        }`}
                      >
                        {inc.aquaRank}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                        <span className="caption-5 text-slate-400 block">
                          Estimated Loss
                        </span>
                        <span className="title-3 font-mono text-white">
                          {inc.lossLps}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                        <span className="caption-5 text-slate-400 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#00D4FF]" />
                          Residents
                        </span>
                        <span className="title-3 font-mono text-white">
                          {inc.residents}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-3">
                        <span className="caption-5 text-slate-400 flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-[#FF5A5F]" />
                          Critical Sites
                        </span>
                        <span className="title-3 font-mono text-white">
                          {inc.hospitals} Hosp · {inc.schools} Sch
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {inc.factors.map((f) => (
                      <div key={f.label} className="space-y-1">
                        <div className="flex justify-between caption-5 font-mono text-slate-300">
                          <span>{f.label}</span>
                          <span>
                            {f.value.toFixed(1)} / {f.max}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#0F1A2E] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(f.value / f.max) * 100}%`,
                              backgroundColor: f.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </SectionReveal>
            );
          })}
        </div>

        {/* Benchmark Comparison Table Strip */}
        <SectionReveal>
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="title-2 text-white">
                  Simulated Dispatch Benchmark Across 45 Nodes
                </h3>
                <p className="caption-4 text-slate-400">
                  Lower hospital downtime minutes with higher population weighted
                  equity coverage
                </p>
              </div>
              <span className="caption-4 font-mono text-[#22C55E]">
                Demo benchmark · Seed 42
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {STRATEGY_BENCHMARKS.map((st) => (
                <div
                  key={st.name}
                  className={`rounded-xl p-4 border space-y-3 ${
                    st.best
                      ? "bg-[#172845] border-[#00D4FF]"
                      : "bg-[#0F1A2E] border-[#1E90FF]/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="title-4 text-white">{st.name}</span>
                    <span className="caption-3 font-mono text-[#00D4FF]">
                      Score {st.score}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#09101D] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${st.barPct}%`,
                        backgroundColor: st.best ? "#22C55E" : "#1E90FF",
                      }}
                    />
                  </div>
                  <div className="flex justify-between caption-5 font-mono text-slate-300">
                    <span>Hospital exp: {st.hospitalMin} min</span>
                    <span>Avg delay: {st.delayHrs} hrs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
