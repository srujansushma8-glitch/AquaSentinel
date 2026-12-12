"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  HeartHandshake,
  WifiOff,
  Wrench,
  Check,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/config";

const CORE_FEATURES = [
  {
    title: "Real-Time Leak Detection",
    description:
      "Detects sustained negative pressure residuals and upstream flow surpluses across looped pipe networks while filtering out valve operations and diurnal demand shifts.",
    icon: Activity,
    tag: "Explainable Residuals",
  },
  {
    title: "Equity-Based Prioritization",
    description:
      "Scores incidents with Score = 100 × (0.35R + 0.35I + 0.20W + 0.10D), elevating leaks affecting hospitals, schools, and vulnerable populations.",
    icon: HeartHandshake,
    tag: "Human-Impact Weighted",
  },
  {
    title: "Offline-First Monitoring",
    description:
      "Lightweight local simulation and buffered JSON telemetry allow ward controllers to detect and rank anomalies even during intermittent WAN connectivity.",
    icon: WifiOff,
    tag: "Resilient Edge Mode",
  },
  {
    title: "Smart Repair Recommendations",
    description:
      "Pairs each ranked incident with pipe material/age context, sector valve isolation guidance, and temporary critical-facility bypass advice.",
    icon: Wrench,
    tag: "Actionable Dispatch",
  },
];

interface BenchmarkRow {
  strategy: string;
  hospital_exposure_minutes: number;
  school_exposure_minutes: number;
  population_weighted_delay_hours: number;
  equity_weighted_impact_score: number;
}

const FALLBACK_BENCHMARKS: BenchmarkRow[] = [
  {
    strategy: "FIFO",
    hospital_exposure_minutes: 540,
    school_exposure_minutes: 1080,
    population_weighted_delay_hours: 7.42,
    equity_weighted_impact_score: 51.9,
  },
  {
    strategy: "Largest-Leak-First",
    hospital_exposure_minutes: 360,
    school_exposure_minutes: 720,
    population_weighted_delay_hours: 5.76,
    equity_weighted_impact_score: 56.9,
  },
  {
    strategy: "AquaSentinel",
    hospital_exposure_minutes: 180,
    school_exposure_minutes: 360,
    population_weighted_delay_hours: 4.58,
    equity_weighted_impact_score: 61.5,
  },
];

export function FeaturesSection() {
  const [benchmarks, setBenchmarks] =
    useState<BenchmarkRow[]>(FALLBACK_BENCHMARKS);
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/pipeline/demo?seed=42&node_count=45`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.benchmarks?.strategies) return;
        setBenchmarks(data.benchmarks.strategies);
        setLiveConnected(true);
      })
      .catch(() => {
        // Fallback deterministic benchmarks remain displayed cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="features"
      className="py-24 sm:py-28 bg-gradient-to-b from-abyss via-navy/85 to-abyss"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-aqua-400 mb-3">
              Key Features
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for rapid triage and{" "}
              <span className="text-aqua-300">measurable equity gains.</span>
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Every decision is transparent: configurable prioritization weights
            and auditable FIFO vs. Largest-Leak-First benchmarks.
          </p>
        </motion.div>

        {/* 4 Core Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
          {CORE_FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                className="glass-panel rounded-3xl p-6 sm:p-7 hover:border-aqua-400/40 transition-all group"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-aqua-500/10 border border-aqua-400/25 flex items-center justify-center group-hover:bg-aqua-500/20 transition-colors">
                    <Icon className="w-6 h-6 text-aqua-300" />
                  </div>
                  <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-navy border border-sky-400/20 text-sky-300">
                    {feature.tag}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mb-2.5">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Benchmarking Engine Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="glass-panel rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-aqua-500/15 border border-aqua-400/30 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-aqua-300" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white">
                  Equity-Aware Benchmarking Comparison
                </h3>
                <p className="text-xs text-slate-400">
                  45-node synthetic 3-ward crisis simulation • Score = 100 ×
                  (0.35R + 0.35I + 0.20W + 0.10D)
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-full bg-navy border border-sky-400/25 text-aqua-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  liveConnected ? "bg-emerald-400" : "bg-sky-400"
                }`}
              />
              {liveConnected ? "Live FastAPI Telemetry" : "Deterministic Benchmark Snapshot"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {benchmarks.map((row) => {
              const isAqua = row.strategy === "AquaSentinel";
              return (
                <div
                  key={row.strategy}
                  className={`rounded-2xl p-5 border transition ${
                    isAqua
                      ? "bg-marine/85 border-aqua-400/50 shadow-lg shadow-aqua-500/10"
                      : "bg-navy/70 border-sky-400/15"
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-bold text-white text-base">
                      {row.strategy}
                    </span>
                    {isAqua && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-aqua-500/20 text-aqua-300 border border-aqua-400/30">
                        <Check className="w-3 h-3" /> Optimal
                      </span>
                    )}
                  </div>

                  <dl className="space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Hospital Exposure</dt>
                      <dd className="font-mono font-semibold text-white">
                        {row.hospital_exposure_minutes} min
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">School Exposure</dt>
                      <dd className="font-mono font-semibold text-white">
                        {row.school_exposure_minutes} min
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Pop-Weighted Delay</dt>
                      <dd className="font-mono font-semibold text-white">
                        {row.population_weighted_delay_hours} hrs
                      </dd>
                    </div>
                    <div className="pt-2 border-t border-sky-400/15 flex justify-between items-center">
                      <dt className="text-slate-300 font-medium">
                        Equity Impact Score
                      </dt>
                      <dd
                        className={`font-mono text-sm font-bold ${
                          isAqua ? "text-aqua-300" : "text-slate-200"
                        }`}
                      >
                        {row.equity_weighted_impact_score}/100
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
