"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Droplets, HeartPulse, ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    icon: Droplets,
    title: "Traditional Monitoring Misses Context",
    text: "Raw threshold alarms cannot distinguish a harmless valve throttle from a sub-surface pipe fracture—flooding crews with false positives.",
  },
  {
    icon: Building2,
    title: "Largest Leaks Aren't Always Most Urgent",
    text: "A massive burst in an unoccupied industrial corridor may lose more water, while a moderate drop beside a hospital puts patients at immediate risk.",
  },
  {
    icon: HeartPulse,
    title: "Equity-First Community Protection",
    text: "AquaSentinel weighs hospital proximity, schools, resident density, and ward vulnerability alongside hydraulic confidence.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="py-24 sm:py-28 bg-[#0B1220] relative overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Editorial Split */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[#00D4FF]">
              <ShieldCheck className="w-4 h-4" />
              About AquaSentinel
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.12]">
              From Passive Pipe Monitoring to{" "}
              <span className="text-[#1E90FF]">Human-Centered Response</span>
            </h2>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Municipal water utilities rely on reactive burst reports or
              volume-only triage. AquaSentinel transforms simulated hydraulic
              telemetry into explainable, equity-weighted decisions so repair
              crews protect vulnerable communities first.
            </p>

            <div className="space-y-4 pt-2">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 rounded-2xl bg-[#0F1D34]/70 border border-[#1E90FF]/20 p-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#1E90FF]/15 border border-[#1E90FF]/35 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#00D4FF]" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300/90 mt-1 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors"
              >
                <span>Explore Full Mission &amp; Context</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* Right Infrastructure Photography */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl overflow-hidden border border-[#1E90FF]/30 shadow-[0_24px_60px_rgba(2,8,20,0.7)]">
              <img
                src="/images/industrial-pipeline.jpg"
                alt="Industrial municipal water pipeline manifold and pressure monitoring valves"
                className="w-full h-[380px] sm:h-[460px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/25 to-transparent" />

              <div className="absolute bottom-5 inset-x-5 rounded-2xl bg-[#0B1526]/90 backdrop-blur-xl border border-[#1E90FF]/30 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#00D4FF]">
                    Software-Simulated Intelligence
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    No Physical Municipal Sensors Required to Evaluate
                  </p>
                </div>
                <div className="flex items-center gap-5 font-mono">
                  <div>
                    <span className="block text-[10px] text-slate-400">Network Scale</span>
                    <span className="text-base font-bold text-white">12 → 45 Nodes</span>
                  </div>
                  <div className="h-7 w-px bg-sky-400/20" />
                  <div>
                    <span className="block text-[10px] text-slate-400">Simulated Zones</span>
                    <span className="text-base font-bold text-[#00D4FF]">3 Wards</span>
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
