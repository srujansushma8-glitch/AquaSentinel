"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CloudArrowUp,
  Pulse,
  Scales,
  Wrench,
} from "@phosphor-icons/react";
import { AQUA_EASE, SectionReveal } from "@/components/ui/AquaMotion";

export function FeaturesSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="features" className="py-24 bg-[#0F1A2E]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-[680px] space-y-3">
            <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              Key Capabilities
            </p>
            <h2 className="heading-3 text-white">
              Four engineering modules built for reliable municipal water response
            </h2>
          </div>

          <Link
            href="/features"
            className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white motion-aqua-hover shrink-0"
          >
            <span>Open feature specifications</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Real Time Leak Detection */}
          <SectionReveal>
            <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between gap-6 motion-aqua-hover">
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center">
                  <Pulse className="w-6 h-6 text-[#1E90FF]" weight="duotone" />
                </div>
                <span className="caption-3 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#1E90FF]/30 text-[#00D4FF]">
                  Residual Z Score Engine
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="heading-5 text-white">Real Time Leak Detection</h3>
                <p className="body-6 text-slate-300">
                  Compares observed pressures and nodal flows against calibrated
                  WNTR baselines while filtering scheduled valve adjustments and
                  expected ward demand waves.
                </p>
              </div>

              <div className="rounded-xl bg-[#09101D] border border-[#1E90FF]/20 p-4">
                <div className="flex items-center justify-between caption-4 font-mono mb-2">
                  <span className="text-slate-400">
                    Pressure Residual · Demo Node W2_J08
                  </span>
                  <span className="text-[#FF5A5F] font-semibold">
                    minus 1.19 m · plus 27.8 L/s
                  </span>
                </div>
                <svg viewBox="0 0 320 56" className="w-full h-14">
                  <path
                    d="M0,18 L60,16 L120,17 L180,15 L240,17 L320,16"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <motion.path
                    initial={prefersReducedMotion ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.1, ease: AQUA_EASE }}
                    d="M0,18 L60,17 L110,19 L145,38 L210,44 L270,42 L320,45"
                    fill="none"
                    stroke="#FF5A5F"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </article>
          </SectionReveal>

          {/* Card 2: Equity Based Prioritization */}
          <SectionReveal delay={0.08}>
            <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between gap-6 motion-aqua-hover">
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#00D4FF]/35 flex items-center justify-center">
                  <Scales className="w-6 h-6 text-[#00D4FF]" weight="duotone" />
                </div>
                <span className="caption-3 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#00D4FF]/30 text-[#00D4FF]">
                  0.35R + 0.35I + 0.20W + 0.10D
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="heading-5 text-white">Equity Based Prioritization</h3>
                <p className="body-6 text-slate-300">
                  Balances leak likelihood, sensor confidence, hospital and
                  school exposure, water loss severity, and incident duration into
                  transparent crew queues.
                </p>
              </div>

              <div className="rounded-xl bg-[#09101D] border border-[#1E90FF]/20 p-4 space-y-3">
                {[
                  { label: "Reliability & Confidence (35%)", pct: 86, color: "#1E90FF" },
                  { label: "Human & Hospital Impact (35%)", pct: 92, color: "#FF5A5F" },
                  { label: "Water Loss & Duration (30%)", pct: 74, color: "#00D4FF" },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between caption-5 font-mono text-slate-300">
                      <span>{bar.label}</span>
                      <span>{bar.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#13213A] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </SectionReveal>

          {/* Card 3: Offline First Monitoring */}
          <SectionReveal delay={0.12}>
            <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between gap-6 motion-aqua-hover">
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#22C55E]/35 flex items-center justify-center">
                  <CloudArrowUp className="w-6 h-6 text-[#22C55E]" weight="duotone" />
                </div>
                <span className="caption-3 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#22C55E]/30 text-[#22C55E]">
                  SQLite WAL · IndexedDB
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="heading-5 text-white">Offline First Monitoring</h3>
                <p className="body-6 text-slate-300">
                  Operates seamlessly during field network blackouts by queuing
                  mutations locally in IndexedDB and replaying idempotently to
                  SQLite WAL upon reconnect.
                </p>
              </div>

              <div className="rounded-xl bg-[#09101D] border border-[#1E90FF]/20 p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="caption-5 font-mono text-slate-400 block">
                    Local Outbox Queue
                  </span>
                  <span className="title-2 font-mono text-white">
                    Zero dropped events
                  </span>
                </div>
                <span className="rounded-lg bg-[#13213A] border border-[#22C55E]/40 px-3 py-1 caption-3 font-mono text-[#22C55E]">
                  Replay Verified
                </span>
              </div>
            </article>
          </SectionReveal>

          {/* Card 4: Smart Repair Recommendations */}
          <SectionReveal delay={0.16}>
            <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between gap-6 motion-aqua-hover">
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#F5A524]/35 flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-[#F5A524]" weight="duotone" />
                </div>
                <span className="caption-3 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#F5A524]/30 text-[#F5A524]">
                  Decision Support Only
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="heading-5 text-white">
                  Smart Repair Recommendations
                </h3>
                <p className="body-6 text-slate-300">
                  Matches each prioritized incident with nearby valve isolation
                  steps, emergency bypass checklists, and crew specialty scoring
                  before engineers approve dispatch.
                </p>
              </div>

              <div className="rounded-xl bg-[#09101D] border border-[#1E90FF]/20 p-4 flex flex-wrap items-center justify-between gap-2">
                <span className="caption-4 font-mono text-slate-300">
                  Team Bravo · Pipe Sealing
                </span>
                <span className="caption-3 font-mono text-[#00D4FF]">
                  94% skill match · 11 min ETA
                </span>
              </div>
            </article>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
