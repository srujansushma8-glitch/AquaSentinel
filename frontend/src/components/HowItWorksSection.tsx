"use client";

import { motion } from "framer-motion";
import { Activity, ArrowRight, Radio, Scale, Wrench } from "lucide-react";

const PROCESS_STEPS = [
  {
    num: "01",
    title: "Monitor",
    subtitle: "Virtual Pipeline Telemetry",
    description:
      "Simulated pressure (bar) and flow (L/s) readings stream continuously from virtual WNTR/EPANET junctions across 3 simulated wards.",
    icon: Radio,
    accent: "#1E90FF",
  },
  {
    num: "02",
    title: "Detect",
    subtitle: "Observed vs. Expected Residuals",
    description:
      "Residuals isolate sustained pressure drops and unmetered inflow surges while filtering out scheduled valve throttles and demand shifts.",
    icon: Activity,
    accent: "#00D4FF",
  },
  {
    num: "03",
    title: "Prioritize",
    subtitle: "Equity & Impact Scoring",
    description:
      "Suspected and confirmed leaks are ranked using likelihood, sensor confidence, hospital/school impact, water loss, and duration.",
    icon: Scale,
    accent: "#FF5A5F",
  },
  {
    num: "04",
    title: "Recommend",
    subtitle: "Actionable Dispatch Plan",
    description:
      "Operators receive valve isolation guidance, crew skill matches, and critical-facility bypass advisories ordered by urgency.",
    icon: Wrench,
    accent: "#22C55E",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-24 sm:py-28 bg-gradient-to-b from-[#0B1220] via-[#0B2A4A]/35 to-[#0B1220] relative overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
            How AquaSentinel Works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Four connected stages from{" "}
            <span className="text-[#1E90FF]">hydraulic anomaly to crew dispatch</span>
          </h2>
        </motion.div>

        {/* Horizontal 4-Step Connected Process Diagram */}
        <div className="relative">
          {/* Desktop Horizontal Connecting Pipe Line */}
          <div
            className="hidden lg:block absolute top-14 left-[10%] right-[10%] h-[3px] rounded-full bg-[#0B2A4A] overflow-hidden"
            aria-hidden="true"
          >
            <motion.div
              animate={{ x: ["-100%", "100%"] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
              className="w-1/2 h-full bg-gradient-to-r from-transparent via-[#00D4FF] to-transparent"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {PROCESS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="relative rounded-2xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between transition-all hover:-translate-y-1 shadow-[0_12px_32px_rgba(2,8,20,0.5)]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center border shadow-lg"
                        style={{
                          backgroundColor: `${step.accent}18`,
                          borderColor: `${step.accent}55`,
                        }}
                      >
                        <Icon className="w-6 h-6" style={{ color: step.accent }} />
                      </div>
                      <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#0B1220] border border-sky-400/20 text-slate-300">
                        STEP {step.num}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1">{step.title}</h3>
                    <p className="text-xs font-mono text-[#00D4FF] mb-3">{step.subtitle}</p>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {step.description}
                    </p>
                  </div>

                  {idx < PROCESS_STEPS.length - 1 && (
                    <div className="hidden lg:flex items-center justify-end mt-5 text-[#00D4FF]/65">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
