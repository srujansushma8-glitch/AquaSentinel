"use client";

import Link from "next/link";
import { ArrowRight, Buildings, Drop, Heartbeat, ShieldCheck } from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const PILLARS = [
  {
    icon: Drop,
    title: "Raw threshold alarms miss context",
    text: "Static alert thresholds cannot distinguish a harmless scheduled valve throttle from a buried pipe break, flooding operators with false dispatches.",
  },
  {
    icon: Buildings,
    title: "Largest leaks are not always most urgent",
    text: "An industrial feeder break may spill more liters per hour while a smaller pressure drop beside a regional hospital leaves patients without safe supply.",
  },
  {
    icon: Heartbeat,
    title: "Equity weighted community protection",
    text: "AquaSentinel combines hydraulic leak reliability with hospital access, schools, resident density, and ward vulnerability into one explainable priority queue.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Editorial Split */}
          <SectionReveal className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <ShieldCheck className="w-4 h-4" weight="duotone" />
              <span>About AquaSentinel</span>
            </div>

            <h2 className="heading-3 sm:heading-2 text-white max-w-[680px]">
              From passive monitoring to{" "}
              <span className="text-[#1E90FF]">human centered response</span>
            </h2>

            <p className="body-3 text-slate-300 max-w-[680px]">
              Municipal utilities still rely on citizen burst calls or volume only
              triage. AquaSentinel transforms simulated hydraulic telemetry into
              explainable decisions so repair crews safeguard vulnerable wards first.
            </p>

            <div className="space-y-4 pt-2">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="flex items-start gap-4 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#00D4FF]" weight="duotone" />
                    </div>
                    <div>
                      <h3 className="title-3 text-white">{item.title}</h3>
                      <p className="body-6 text-slate-300 mt-1">{item.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white motion-aqua-hover"
              >
                <span>Read platform manifesto</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </SectionReveal>

          {/* Right Infrastructure Photography */}
          <SectionReveal delay={0.1} className="lg:col-span-6">
            <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-3 space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#1E90FF]/25">
                <img
                  src="/images/industrial-pipeline.jpg"
                  alt="Industrial municipal water pipeline manifold and pressure monitoring valves"
                  className="w-full h-[360px] sm:h-[420px] object-cover"
                />
              </div>

              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="caption-3 font-mono uppercase tracking-wider text-[#00D4FF]">
                    Software Simulated Intelligence
                  </p>
                  <p className="title-3 text-white mt-1">
                    Zero physical sensors required for testing
                  </p>
                </div>
                <div className="flex items-center gap-6 font-mono">
                  <div>
                    <span className="caption-5 text-slate-400 block">
                      Network scale
                    </span>
                    <span className="title-3 text-white">12 to 45 nodes</span>
                  </div>
                  <div>
                    <span className="caption-5 text-slate-400 block">
                      Simulated scope
                    </span>
                    <span className="title-3 text-[#00D4FF]">3 wards</span>
                  </div>
                </div>
              </div>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
