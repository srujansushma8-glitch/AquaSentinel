"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChartLineUp,
  CloudArrowUp,
  Pulse,
  Scales,
  SlidersHorizontal,
  Wrench,
} from "@phosphor-icons/react";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

const MODULES = [
  {
    id: "detection",
    name: "Intelligent Leak Detection",
    badge: "Observed vs Expected",
    icon: Pulse,
    color: "#1675D1",
    summary:
      "Continuously evaluates nodal pressure and inflow residuals across rolling persistence windows so transient valve throttling or demand peaks never masquerade as burst mains.",
    specs: [
      "Separates suspected anomalies from confirmed sustained incidents",
      "Assigns explainable sensor confidence alongside each alert row",
      "Tracks valve operation windows to prevent maintenance false alarms",
    ],
  },
  {
    id: "risk",
    name: "Predictive Risk Analysis",
    badge: "Corridor Risk Scoring",
    icon: ChartLineUp,
    color: "#B45309",
    summary:
      "Evaluates pipe age, material vulnerability (Cast Iron, Ductile Iron, HDPE, PVC), pressure variance, and recurring anomaly streaks to highlight fragile network corridors early.",
    specs: [
      "Classifies pipeline corridors across Normal, Watch, and Critical tiers",
      "Surfaces high-risk aging mains before minor seepage escalates",
      "Feeds corridor vulnerability context into inspection planning",
    ],
  },
  {
    id: "equity",
    name: "Equity-Based Repair Prioritization",
    badge: "0.35R + 0.35I + 0.20W + 0.10D",
    icon: Scales,
    color: "#1675D1",
    summary:
      "Scores every suspected break between 0 and 100 using normalized weights across leak reliability, human impact, lost water volume, and duration, with full rationale breakdown.",
    specs: [
      "Counts nearby hospitals, primary schools, and affected resident households",
      "Benchmarks every queue live against FIFO and Largest Leak First",
      "Allows chief engineers to audit exact sub-factor contributions",
    ],
  },
  {
    id: "repairs",
    name: "Smart Repair Recommendations",
    badge: "Skill & Valve Match",
    icon: Wrench,
    color: "#B45309",
    summary:
      "Generates non-autonomous decision support advisories matching incident pipe material, distance, specialty crew availability, and valve isolation sequence.",
    specs: [
      "Computes crew skill match scores and travel ETA per ward corridor",
      "Enforces human engineer sign-off before repair status dispatch",
      "Streams status updates directly from field crew mobile console",
    ],
  },
  {
    id: "offline",
    name: "Offline-First Monitoring",
    badge: "SQLite WAL + IndexedDB",
    icon: CloudArrowUp,
    color: "#15803D",
    summary:
      "Keeps operations running seamlessly in low-signal basements or field zones by storing browser mutations in IndexedDB and flushing idempotent sync packets to SQLite WAL.",
    specs: [
      "Simulates network dropout and automatic queue replay in one toggle",
      "Preserves chronological ordering using strict UTC timestamps",
      "Stores cached snapshots per authenticated user scope",
    ],
  },
];

export default function FeaturesPage() {
  const [selectedId, setSelectedId] = useState("equity");
  const [reliabilityW, setReliabilityW] = useState(35);
  const [impactW, setImpactW] = useState(35);
  const [lossW, setLossW] = useState(20);
  const [durationW, setDurationW] = useState(10);

  const selected = MODULES.find((m) => m.id === selectedId) ?? MODULES[2];
  const Icon = selected.icon;

  const totalW = Math.max(reliabilityW + impactW + lossW + durationW, 1);
  const hospitalScore =
    100 *
    ((reliabilityW / totalW) * 0.85 +
      (impactW / totalW) * 0.91 +
      (lossW / totalW) * 0.72 +
      (durationW / totalW) * 0.95);
  const industrialScore =
    100 *
    ((reliabilityW / totalW) * 0.91 +
      (impactW / totalW) * 0.15 +
      (lossW / totalW) * 1.0 +
      (durationW / totalW) * 0.95);

  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B]">
      <Navbar />

      <main id="main-content" className="pt-12 pb-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          {/* Header */}
          <section className="max-w-[680px] space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1675D1]">
                Capability Deep Dive
              </span>
              <span className="h-[1px] w-14 bg-[#B8D4EE]" aria-hidden="true" />
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold leading-tight text-[#06264B]">
              Modular engines built for explainable water triage
            </h1>
            <p className="text-sm sm:text-base text-[#334E68]">
              Inspect every core AquaSentinel module below or adjust the priority
              weights in the live sandbox to see how human impact reshapes crew order.
            </p>
          </section>

          {/* Interactive Module Selector Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-4 space-y-3">
              {MODULES.map((mod) => {
                const MIcon = mod.icon;
                const active = mod.id === selected.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedId(mod.id)}
                    className={`w-full rounded-2xl p-4 border text-left flex items-center gap-4 transition-colors ${
                      active
                        ? "bg-[#06264B] border-[#06264B] text-white shadow-[0_12px_28px_rgba(6,38,75,0.16)]"
                        : "bg-white border-[#DCE7F4] hover:border-[#1675D1] text-[#06264B]"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? "bg-[#031A35]" : "bg-[#EAF4FC]"
                      }`}
                    >
                      <MIcon
                        className="w-5 h-5"
                        style={{ color: active ? "#56B8F5" : mod.color }}
                        weight="duotone"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{mod.name}</p>
                      <p className={`text-[11px] font-mono ${active ? "text-[#56B8F5]" : "text-[#1675D1]"}`}>
                        {mod.badge}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-white border border-[#DCE7F4] p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] flex items-center justify-center">
                    <Icon className="w-6 h-6" style={{ color: selected.color }} weight="duotone" />
                  </div>
                  <div>
                    <span className="text-xs font-mono font-semibold text-[#1675D1] block">
                      {selected.badge}
                    </span>
                    <h2 className="text-xl font-bold text-[#06264B]">{selected.name}</h2>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#334E68]">{selected.summary}</p>

                <div className="grid grid-cols-1 gap-3 pt-2">
                  {selected.specs.map((spec) => (
                    <div
                      key={spec}
                      className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] px-4 py-3 text-sm text-[#06264B] flex items-center gap-3"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#1675D1] shrink-0" />
                      <span>{spec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/login?next=%2Fdashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  <span>Open in Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login?next=%2Frepairs"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-4 py-2.5 text-sm font-medium text-[#06264B] hover:bg-[#DCEBFA]"
                >
                  <span>View Priority Queue</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Interactive Equity Weight Sandbox */}
          <section className="rounded-2xl bg-white border border-[#DCE7F4] p-6 sm:p-8 space-y-6 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#1675D1]">
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>DEMO / SIMULATED · Configurable Weight Sandbox</span>
                </div>
                <h2 className="text-xl font-bold text-[#06264B]">
                  Test how policy weights reorder Hospital vs. Industrial leaks
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReliabilityW(35);
                  setImpactW(35);
                  setLossW(20);
                  setDurationW(10);
                }}
                className="rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-3 py-2 text-xs font-semibold text-[#1675D1] hover:bg-[#DCEBFA]"
              >
                Reset default 35 / 35 / 20 / 10
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: "Reliability Weight (R)", val: reliabilityW, set: setReliabilityW },
                  { label: "Human Impact Weight (I)", val: impactW, set: setImpactW },
                  { label: "Water Loss Weight (W)", val: lossW, set: setLossW },
                  { label: "Duration Weight (D)", val: durationW, set: setDurationW },
                ].map((ctrl) => (
                  <label
                    key={ctrl.label}
                    className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 space-y-2 block"
                  >
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#334E68] font-medium">{ctrl.label}</span>
                      <span className="text-[#1675D1] font-semibold">{ctrl.val}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full accent-[#1675D1]"
                    />
                  </label>
                ))}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-xl bg-[#06264B] text-white p-4 flex items-center justify-between gap-4 shadow-md">
                  <div>
                    <span className="text-[11px] font-mono text-[#56B8F5] block">
                      Ward 2 Hospital Feeder (27.9 L/s)
                    </span>
                    <span className="text-sm font-semibold">1 Hospital · 2 Schools</span>
                  </div>
                  <span className="text-2xl font-bold font-mono tabular-nums">
                    {hospitalScore.toFixed(1)}
                  </span>
                </div>

                <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] p-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-mono text-[#627D98] block">
                      Ward 3 Industrial Trunk (41.1 L/s)
                    </span>
                    <span className="text-sm font-semibold text-[#06264B]">0 Hospitals · 0 Schools</span>
                  </div>
                  <span className="text-2xl font-bold font-mono text-[#334E68] tabular-nums">
                    {industrialScore.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <FinalCtaSection />
    </div>
  );
}
