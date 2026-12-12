"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CloudOff,
  Scale,
  Wrench,
} from "lucide-react";

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 sm:py-28 bg-[#0B1220] relative">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
              Key Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Four core engines built for{" "}
              <span className="text-[#1E90FF]">resilient water operations</span>
            </h2>
          </div>
          <Link
            href="/features"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>View Detailed Feature Specs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* 4 Visually Distinct Feature Cards (Each with unique interactive/data visual) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Real-Time Leak Detection (with Residual Sparkline SVG) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            whileHover={{ y: -4 }}
            className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 hover:border-[#00D4FF]/50 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#1E90FF]/15 border border-[#1E90FF]/40 flex items-center justify-center">
                <Activity className="w-6 h-6 text-[#1E90FF]" />
              </div>
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#0B1220] border border-[#1E90FF]/30 text-[#00D4FF]">
                Residual Z-Score Engine
              </span>
            </div>

            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Real-Time Leak Detection
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Compares observed vs. baseline WNTR pressures and nodal mass
                balance to isolate genuine leaks while filtering scheduled valve
                operations and ward demand shifts.
              </p>
            </div>

            {/* Unique Visual: Observed vs Expected Pressure Drop */}
            <div className="rounded-2xl bg-[#08101E] border border-sky-400/15 p-4">
              <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                <span className="text-slate-400">Pressure Residual (Demo Node W2_J08)</span>
                <span className="text-[#FF5A5F] font-semibold">-1.19 m / +27.8 L/s</span>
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
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2 }}
                  d="M0,18 L60,17 L110,19 L145,38 L210,44 L270,42 L320,45"
                  fill="none"
                  stroke="#FF5A5F"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </motion.div>

          {/* Card 2: Equity-Based Prioritization (with Formula Factor Bars) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            whileHover={{ y: -4 }}
            className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 hover:border-[#00D4FF]/50 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#00D4FF]/15 border border-[#00D4FF]/40 flex items-center justify-center">
                <Scale className="w-6 h-6 text-[#00D4FF]" />
              </div>
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#0B1220] border border-[#00D4FF]/30 text-[#00D4FF]">
                0.35R + 0.35I + 0.20W + 0.10D
              </span>
            </div>

            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Equity-Based Prioritization
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Elevates repairs serving hospitals, schools, and dense
                vulnerable neighborhoods so critical social infrastructure never
                waits behind low-impact faults.
              </p>
            </div>

            {/* Unique Visual: Factor Weight Distribution */}
            <div className="rounded-2xl bg-[#08101E] border border-sky-400/15 p-4 space-y-2.5">
              <div className="flex justify-between text-[11px] font-mono text-slate-300">
                <span>Reliability (35%)</span>
                <span>Human Impact (35%)</span>
                <span>Loss + Duration (30%)</span>
              </div>
              <div className="h-3 rounded-full overflow-hidden flex bg-[#0B1220]">
                <div className="w-[35%] bg-[#1E90FF]" />
                <div className="w-[35%] bg-[#FF5A5F]" />
                <div className="w-[20%] bg-[#00D4FF]" />
                <div className="w-[10%] bg-[#F5A524]" />
              </div>
            </div>
          </motion.div>

          {/* Card 3: Offline-First Monitoring (with SQLite WAL + IndexedDB Sync Visual) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            whileHover={{ y: -4 }}
            className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 hover:border-[#00D4FF]/50 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#1E90FF]/15 border border-[#1E90FF]/40 flex items-center justify-center">
                <CloudOff className="w-6 h-6 text-[#1E90FF]" />
              </div>
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#0B1220] border border-[#22C55E]/35 text-[#22C55E]">
                SQLite WAL + IndexedDB
              </span>
            </div>

            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Offline-First Monitoring
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Dual-layer persistence buffers field acknowledgements in browser
                IndexedDB and server SQLite outbox tables, reconciling with
                idempotency keys when connectivity returns.
              </p>
            </div>

            {/* Unique Visual: Sync Pipeline State */}
            <div className="rounded-2xl bg-[#08101E] border border-sky-400/15 p-4 flex items-center justify-between gap-3 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-[#0B2A4A] text-sky-200">
                IndexedDB Queue
              </span>
              <span className="flex-1 h-[2px] bg-gradient-to-r from-[#1E90FF] to-[#22C55E]" />
              <span className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E]">
                POST /api/sync
              </span>
            </div>
          </motion.div>

          {/* Card 4: Smart Repair Recommendations (with Advisory Dispatch Card) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            whileHover={{ y: -4 }}
            className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 hover:border-[#00D4FF]/50 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#00D4FF]/15 border border-[#00D4FF]/40 flex items-center justify-center">
                <Wrench className="w-6 h-6 text-[#00D4FF]" />
              </div>
              <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#0B1220] border border-[#F5A524]/35 text-[#F5A524]">
                Pipe-Aware Advisories
              </span>
            </div>

            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Smart Repair Recommendations
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Matches pipe material, age, and critical-facility dependencies
                to sector-valve isolation steps and bypass guidance without
                guessing unverified field actions.
              </p>
            </div>

            {/* Unique Visual: Advisory Snippet */}
            <div className="rounded-2xl bg-[#08101E] border border-sky-400/15 p-4 text-xs">
              <div className="flex items-center justify-between font-mono text-[11px] text-[#00D4FF] mb-1">
                <span>P_W2_07 • Cast Iron (41 yrs)</span>
                <span className="text-[#22C55E]">ETA 18 min (Demo)</span>
              </div>
              <p className="text-slate-300">
                Isolate upstream sector valve &amp; maintain temporary bypass for
                Metro General Hospital (Simulated).
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
