"use client";

import { motion } from "framer-motion";
import { PipelineNetworkCanvas } from "./PipelineNetworkCanvas";

const STEPS = [
  {
    step: "01",
    title: "Simulate Hydraulic Baseline",
    body: "WNTR/EPANET computes expected pressure and flow across 3 simulated wards with diurnal demand curves, varied pipe ages, and seeded noise.",
  },
  {
    step: "02",
    title: "Compute Residuals & Filter Operations",
    body: "Observed telemetry is compared against baseline predictions. Scheduled valve throttles and ward demand surges are filtered so crews chase real leaks.",
  },
  {
    step: "03",
    title: "Classify & Estimate Confidence",
    body: "Sustained multi-interval pressure drops coupled with upstream flow surpluses graduate from suspected leaks to confirmed incidents with neighbor corroboration.",
  },
  {
    step: "04",
    title: "Prioritize by Human Impact",
    body: "Each confirmed incident is scored using reliability, hospital/school impact, water loss, and duration—producing an explainable repair queue.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 sm:py-28 bg-abyss relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mb-14"
        >
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-aqua-400 mb-3">
            How It Works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Physics-backed detection meets{" "}
            <span className="text-aqua-300">equity-first dispatch.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Interactive Pipeline Network */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-7"
          >
            <PipelineNetworkCanvas />
          </motion.div>

          {/* 4-Step Pipeline Breakdown */}
          <div className="lg:col-span-5 space-y-4">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="glass-panel-subtle rounded-2xl p-5 hover:border-aqua-400/35 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-aqua-500/15 border border-aqua-400/25 text-aqua-300 shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
