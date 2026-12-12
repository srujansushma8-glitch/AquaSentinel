"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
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
    name: "Residual Leak Engine",
    badge: "Observed vs Expected",
    icon: Pulse,
    color: "#1E90FF",
    summary:
      "Continuously evaluates nodal pressure and inflow residuals across rolling persistence windows so transient valve throttling or demand peaks never masquerade as burst mains.",
    specs: [
      "Separates suspected anomalies from confirmed sustained incidents",
      "Assigns explainable sensor confidence alongside each alert row",
      "Tracks valve operation windows to prevent maintenance false alarms",
    ],
  },
  {
    id: "equity",
    name: "Equity Impact Scorer",
    badge: "0.35R + 0.35I + 0.20W + 0.10D",
    icon: Scales,
    color: "#00D4FF",
    summary:
      "Scores every suspected break between 0 and 100 using normalized weights across leak reliability, human impact, lost water volume, and duration, with full rationale breakdown.",
    specs: [
      "Counts nearby hospitals, primary schools, and affected resident households",
      "Benchmarks every queue live against FIFO and Largest Leak First",
      "Allows chief engineers to audit exact sub factor contributions",
    ],
  },
  {
    id: "offline",
    name: "Offline Sync Buffer",
    badge: "SQLite WAL + IndexedDB",
    icon: CloudArrowUp,
    color: "#22C55E",
    summary:
      "Keeps operations running seamlessly in low signal basements or field zones by storing browser mutations in IndexedDB and flushing idempotent sync packets to SQLite WAL.",
    specs: [
      "Simulates network dropout and automatic queue replay in one toggle",
      "Preserves chronological ordering using strict UTC timestamps",
      "Stores cached snapshots per authenticated user scope",
    ],
  },
  {
    id: "repairs",
    name: "Smart Crew Advisories",
    badge: "Skill & Valve Match",
    icon: Wrench,
    color: "#F5A524",
    summary:
      "Generates non autonomous decision support advisories matching incident pipe material, distance, specialty crew availability, and valve isolation sequence.",
    specs: [
      "Computes crew skill match scores and travel ETA per ward corridor",
      "Enforces human engineer sign off before repair status dispatch",
      "Streams status updates directly from field crew mobile console",
    ],
  },
];

export default function FeaturesPage() {
  const [selectedId, setSelectedId] = useState("equity");
  const [reliabilityW, setReliabilityW] = useState(35);
  const [impactW, setImpactW] = useState(35);
  const [lossW, setLossW] = useState(20);
  const [durationW, setDurationW] = useState(10);

  const selected = MODULES.find((m) => m.id === selectedId) ?? MODULES[1];
  const Icon = selected.icon;

  // Interactive simulated priority demo calculation (Incident B hospital feeder vs Incident A trunk)
  const totalW = Math.max(reliabilityW + impactW + lossW + durationW, 1);
  const hospitalScore =
    (100 *
      ((reliabilityW / totalW) * 0.85 +
        (impactW / totalW) * 0.91 +
        (lossW / totalW) * 0.72 +
        (durationW / totalW) * 0.95));
  const industrialScore =
    (100 *
      ((reliabilityW / totalW) * 0.91 +
        (impactW / totalW) * 0.15 +
        (lossW / totalW) * 1.0 +
        (durationW / totalW) * 0.95));

  return (
    <div className="min-h-dvh bg-[#0B1220] text-white">
      <Navbar />

      <main id="main-content" className="pt-28 pb-16">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-14">
          {/* Header */}
          <section className="max-w-[680px] space-y-4">
            <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              Capability Deep Dive
            </p>
            <h1 className="heading-2 text-white">
              Modular engines built for explainable water triage
            </h1>
            <p className="body-3 text-slate-300">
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
                    className={`w-full rounded-2xl p-4 border text-left flex items-center gap-4 motion-aqua-hover ${
                      active
                        ? "bg-[#172845] border-[#00D4FF]"
                        : "bg-[#13213A] border-[#1E90FF]/25 hover:border-[#1E90FF]/55"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/30 flex items-center justify-center shrink-0">
                      <MIcon className="w-5 h-5" style={{ color: mod.color }} weight="duotone" />
                    </div>
                    <div>
                      <p className="title-3 text-white">{mod.name}</p>
                      <p className="caption-5 font-mono text-[#00D4FF]">{mod.badge}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center">
                      <Icon className="w-6 h-6" style={{ color: selected.color }} weight="duotone" />
                    </div>
                    <div>
                      <span className="caption-4 font-mono text-[#00D4FF] block">
                        {selected.badge}
                      </span>
                      <h2 className="heading-5 text-white">{selected.name}</h2>
                    </div>
                  </div>
                </div>

                <p className="body-3 text-slate-300">{selected.summary}</p>

                <div className="grid grid-cols-1 gap-3 pt-2">
                  {selected.specs.map((spec) => (
                    <div
                      key={spec}
                      className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 px-4 py-3 body-6 text-slate-200 flex items-center gap-3"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#00D4FF] shrink-0" />
                      <span>{spec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-sm text-white motion-aqua-hover"
                >
                  <span>Open in Console</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/repairs"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 px-4 py-2 button-sm text-slate-200 hover:text-white"
                >
                  <span>View Priority Queue</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Interactive Equity Weight Sandbox */}
          <section className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 caption-3 font-mono text-[#00D4FF]">
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Configurable Weight Sandbox · Simulated Ward Data</span>
                </div>
                <h2 className="heading-5 text-white">
                  Test how policy weights reorder Hospital vs Industrial leaks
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
                className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 px-3 py-2 caption-3 text-[#00D4FF] hover:text-white"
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
                    className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-4 space-y-2 block"
                  >
                    <div className="flex justify-between caption-4 font-mono">
                      <span className="text-slate-300">{ctrl.label}</span>
                      <span className="text-[#00D4FF]">{ctrl.val}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full accent-[#1E90FF]"
                    />
                  </label>
                ))}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-xl bg-[#172845] border border-[#00D4FF] p-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="caption-5 font-mono text-[#00D4FF] block">
                      Ward 2 Hospital Feeder (27.9 L/s)
                    </span>
                    <span className="title-3 text-white">1 Hospital · 2 Schools</span>
                  </div>
                  <span className="heading-4 font-mono text-white tabular-nums">
                    {hospitalScore.toFixed(1)}
                  </span>
                </div>

                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="caption-5 font-mono text-slate-400 block">
                      Ward 3 Industrial Trunk (41.1 L/s)
                    </span>
                    <span className="title-3 text-white">0 Hospitals · 0 Schools</span>
                  </div>
                  <span className="heading-4 font-mono text-slate-300 tabular-nums">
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
