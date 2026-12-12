"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChartLineUp,
  CloudArrowUp,
  Scales,
  Target,
  Wrench,
} from "@phosphor-icons/react";
import { AQUA_EASE, SectionReveal } from "@/components/ui/AquaMotion";

const SOLUTIONS = [
  {
    id: "leak-detection",
    title: "Intelligent Leak Detection",
    icon: Target,
    detail:
      "Compares observed pressures and flows against WNTR/EPANET hydraulic baselines while filtering scheduled valve changes (DEMO / SIMULATED).",
  },
  {
    id: "risk-analysis",
    title: "Predictive Risk Analysis",
    icon: ChartLineUp,
    detail:
      "Evaluates pipe material fatigue, age, pressure variance, and recurring anomaly streaks to highlight fragile corridors early.",
  },
  {
    id: "equity-prioritization",
    title: "Equity-Based Prioritization",
    icon: Scales,
    detail:
      "Ranks repairs using 100 × (0.35R + 0.35I + 0.20W + 0.10D) so hospitals, schools, and dense wards receive urgent protection.",
  },
  {
    id: "repair-recommendations",
    title: "Smart Repair Recommendations",
    icon: Wrench,
    detail:
      "Matches prioritized leaks with nearby valve isolation steps, bypass checklists, and skill-matched repair crew advisories.",
  },
  {
    id: "offline-monitoring",
    title: "Offline-First Monitoring",
    icon: CloudArrowUp,
    detail:
      "Buffers field updates in browser IndexedDB and replays idempotently into SQLite WAL when network connectivity returns.",
  },
];

export function FeaturesSection() {
  const [selectedId, setSelectedId] = useState<string>("leak-detection");
  const prefersReducedMotion = useReducedMotion();
  const active = SOLUTIONS.find((s) => s.id === selectedId) ?? SOLUTIONS[0];

  return (
    <section id="features" className="bg-[#F6F9FD] py-6 sm:py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionReveal>
          <div className="rounded-2xl bg-[#081F40] text-white p-6 sm:p-8 lg:p-10 shadow-[0_18px_48px_rgba(8,31,64,0.22)] border border-[#193B6B]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Banner Title */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
                    Our Core Solutions
                  </span>
                  <span className="h-[1px] w-12 bg-white/25" aria-hidden="true" />
                </div>
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold leading-snug text-white">
                  Complete Intelligence for Water Infrastructure
                </h2>
              </div>

              {/* Right 5-Item Horizontal Feature Strip matching IMAGE 2 */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
                {SOLUTIONS.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = item.id === active.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.42, delay: idx * 0.06, ease: AQUA_EASE }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className={`group px-3 py-4 sm:py-3 flex flex-col items-center text-center gap-3 transition-colors rounded-xl sm:rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                        isActive ? "bg-white/10" : "hover:bg-white/5"
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full border border-white/20 bg-[#0D2B52] flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5">
                        <Icon className="w-5 h-5 text-[#60A5FA]" weight="duotone" />
                      </div>
                      <span className="text-xs sm:text-[13px] font-medium leading-snug text-slate-100">
                        {item.title}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Concise Interactive Detail Strip */}
            <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <motion.p
                key={active.id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: AQUA_EASE }}
                className="text-xs sm:text-sm text-slate-300"
              >
                <span className="font-semibold text-[#60A5FA]">{active.title}:</span>{" "}
                {active.detail}
              </motion.p>
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] hover:text-white shrink-0"
              >
                <span>View full specifications</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
