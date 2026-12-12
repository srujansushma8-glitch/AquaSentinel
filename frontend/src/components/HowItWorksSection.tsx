"use client";

import Link from "next/link";
import {
  ArrowRight,
  Broadcast,
  ChartLineUp,
  Star,
  Wrench,
} from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const PROCESS_STEPS = [
  {
    num: "1",
    title: "1. Monitor",
    description: "Collect simulated pressure & flow sensor data across virtual nodes",
    icon: Broadcast,
  },
  {
    num: "2",
    title: "2. Detect",
    description: "Identify pressure drops, flow anomalies & leak confidence",
    icon: ChartLineUp,
  },
  {
    num: "3",
    title: "3. Prioritize",
    description: "Rank by human impact (hospitals, schools, communities)",
    icon: Star,
  },
  {
    num: "4",
    title: "4. Recommend",
    description: "Deliver actionable valve & repair crew suggestions",
    icon: Wrench,
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-[#F6F9FD] text-[#0A2342] py-12 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Heading Block matching IMAGE 2 */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                  How It Works
                </span>
                <span className="h-[1px] w-14 bg-[#BFD5EE]" aria-hidden="true" />
              </div>

              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#0A2342]">
                From Data to Action
              </h2>

              <p className="text-sm sm:text-base leading-relaxed text-[#475972]">
                AquaSentinel evaluates simulated hydraulic readings, detects
                pressure and flow anomalies, estimates leak likelihood, and
                recommends equity-prioritized repair actions.
              </p>

              <div className="pt-1">
                <Link
                  href="/technology"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1B75FF] hover:bg-[#3388FF] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors"
                >
                  <span>See Process</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right 4-Step Connected Pipeline matching IMAGE 2 */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {PROCESS_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="relative flex flex-col items-center text-center bg-white rounded-2xl border border-[#DCE7F4] p-5 shadow-[0_8px_24px_rgba(10,35,66,0.05)]"
                  >
                    <div className="w-14 h-14 rounded-full bg-[#E4EFFB] border border-[#C6DCF5] flex items-center justify-center mb-3.5">
                      <Icon className="w-6 h-6 text-[#1B75FF]" weight="duotone" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#0A2342]">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#526581] mt-1.5">
                      {step.description}
                    </p>
                    {idx < PROCESS_STEPS.length - 1 && (
                      <ArrowRight
                        className="hidden md:block absolute -right-3.5 top-10 w-4 h-4 text-[#7CA7DA] z-10"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
