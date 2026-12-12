"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Waves, Compass } from "lucide-react";

export function AboutSection() {
  return (
    <section
      id="about"
      className="relative py-24 sm:py-28 bg-gradient-to-b from-abyss via-navy to-abyss overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-aqua-400">
              <Waves className="w-4 h-4" />
              About AquaSentinel
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
              From passive pipe telemetry to{" "}
              <span className="text-aqua-300">human-centered response.</span>
            </h2>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Aging municipal water mains lose millions of liters daily before a
              surface burst ever becomes visible. Worse, traditional repair
              queues treat every leak equally—leaving hospitals, schools, and
              dense residential wards waiting behind low-impact faults.
            </p>

            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              AquaSentinel pairs physics-based hydraulic simulation with
              explainable residual detection and an equity-aware scoring model.
              Operators see not only <em>where</em> a pipe is losing pressure,
              but <em>who</em> depends on it and which repair protects the most
              people first.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="glass-panel-subtle rounded-2xl p-4">
                <ShieldCheck className="w-5 h-5 text-emerald-400 mb-2" />
                <p className="text-sm font-semibold text-white">
                  Zero Black-Box Alerts
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Every alert carries pressure/flow residuals, valve-filtering
                  proof, and neighbor sensor corroboration.
                </p>
              </div>
              <div className="glass-panel-subtle rounded-2xl p-4">
                <Compass className="w-5 h-5 text-aqua-300 mb-2" />
                <p className="text-sm font-semibold text-white">
                  Virtual Twin Validated
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Tested across 12- to 45-node synthetic 3-ward networks with
                  cast iron, ductile iron, HDPE, and PVC mains.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Industrial Pipeline Visual */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl overflow-hidden border border-sky-400/20 shadow-2xl shadow-abyss">
              <img
                src="/images/industrial-pipeline.jpg"
                alt="Industrial municipal water main pipelines with pressure sensors and control valves"
                className="w-full h-[360px] sm:h-[430px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/25 to-transparent" />

              {/* Restrained Overlay Panel */}
              <div className="absolute bottom-5 inset-x-5 glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-aqua-300">
                    Telemetry Calibration
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    Valve &amp; Demand-Shift Aware Filtering
                  </p>
                </div>
                <div className="flex items-center gap-5 font-mono">
                  <div>
                    <span className="block text-[11px] text-slate-400">
                      Nodes Scaled
                    </span>
                    <span className="text-lg font-bold text-white">
                      12 → 45
                    </span>
                  </div>
                  <div className="h-8 w-px bg-sky-400/20" />
                  <div>
                    <span className="block text-[11px] text-slate-400">
                      Sim Wards
                    </span>
                    <span className="text-lg font-bold text-aqua-300">
                      3 Zones
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
