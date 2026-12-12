"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Broadcast,
  Pulse,
  Scales,
  Wrench,
} from "@phosphor-icons/react";
import { AQUA_EASE, SectionReveal } from "@/components/ui/AquaMotion";

const PROCESS_STEPS = [
  {
    num: "01",
    title: "Monitor",
    subtitle: "Virtual pipeline telemetry",
    description:
      "Simulated pressure and flow readings stream continuously from virtual WNTR junctions across three simulated wards.",
    icon: Broadcast,
    accent: "#1E90FF",
  },
  {
    num: "02",
    title: "Detect",
    subtitle: "Observed vs expected residuals",
    description:
      "Residual analysis isolates sustained pressure drops and unmetered inflow surges while filtering scheduled valve changes.",
    icon: Pulse,
    accent: "#00D4FF",
  },
  {
    num: "03",
    title: "Prioritize",
    subtitle: "Equity and impact scoring",
    description:
      "Suspected and confirmed leaks are ranked using likelihood, sensor confidence, hospital proximity, water loss, and duration.",
    icon: Scales,
    accent: "#FF5A5F",
  },
  {
    num: "04",
    title: "Recommend",
    subtitle: "Explainable crew guidance",
    description:
      "Engineers receive valve isolation guidance, skill matched crew suggestions, and bypass notes ordered by urgency.",
    icon: Wrench,
    accent: "#22C55E",
  },
];

export function HowItWorksSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="max-w-[680px] mb-12 space-y-3">
          <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
            How AquaSentinel Works
          </p>
          <h2 className="heading-3 text-white">
            Four connected stages from hydraulic anomaly to dispatch guidance
          </h2>
        </SectionReveal>

        <div className="relative">
          {/* Desktop Connecting Water Line */}
          <div
            className="hidden lg:block absolute top-14 left-12 right-12 h-1 rounded-full bg-[#13213A] overflow-hidden"
            aria-hidden="true"
          >
            <motion.div
              animate={
                prefersReducedMotion ? undefined : { x: ["-100%", "100%"] }
              }
              transition={{ duration: 3.2, repeat: Infinity, ease: AQUA_EASE }}
              className="w-1/2 h-full bg-[#00D4FF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {PROCESS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <SectionReveal key={step.num} delay={idx * 0.08}>
                  <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 p-6 flex flex-col justify-between gap-6 motion-aqua-hover hover:-translate-y-1">
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center">
                          <Icon
                            className="w-6 h-6"
                            style={{ color: step.accent }}
                            weight="duotone"
                          />
                        </div>
                        <span className="caption-3 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#1E90FF]/25 text-slate-300">
                          STEP {step.num}
                        </span>
                      </div>

                      <h3 className="heading-6 text-white mb-1">{step.title}</h3>
                      <p className="caption-3 font-mono text-[#00D4FF] mb-3">
                        {step.subtitle}
                      </p>
                      <p className="body-6 text-slate-300">{step.description}</p>
                    </div>

                    {idx < PROCESS_STEPS.length - 1 && (
                      <div className="hidden lg:flex items-center justify-end text-[#00D4FF]">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </article>
                </SectionReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
