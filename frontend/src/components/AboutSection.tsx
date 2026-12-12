"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

export function AboutSection() {
  return (
    <section id="about" className="bg-[#F6F9FD] text-[#0A2342] pt-16 pb-12 sm:pt-20 sm:pb-14">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column matching IMAGE 2 */}
          <SectionReveal className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                About AquaSentinel
              </span>
              <span className="h-[1px] w-16 bg-[#BFD5EE]" aria-hidden="true" />
            </div>

            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-[1.15] text-[#0A2342]">
              Tackling Water Loss, Building a Resilient City
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-[#475972]">
              Underground pipeline leaks waste millions of litres of treated water
              every day before surface flooding ever appears. AquaSentinel detects
              suspected leaks from simulated hydraulic telemetry, predicts pipe
              risks, and prioritizes repairs around hospitals, schools, and
              communities for a smarter, more sustainable Bengaluru.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/about"
                className="group inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#EDF4FC] active:scale-[0.98] border border-[#CBD9EA] px-5 py-2.5 text-sm font-medium text-[#0A2342] shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B75FF]"
              >
                <span>Our Mission</span>
                <ArrowRight className="w-4 h-4 text-[#1B75FF] transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#526581] bg-[#E8F1FB] border border-[#C9DDF3] rounded-full px-3 py-1">
                DEMO / SIMULATED
              </span>
            </div>
          </SectionReveal>

          {/* Right Realistic Underground Pipeline Trench Image */}
          <SectionReveal delay={0.08} className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-[#D4E2F3] bg-white p-2 shadow-[0_14px_36px_rgba(10,35,66,0.1)]">
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src="/images/underground-pipeline-trench.jpg"
                  alt="Excavated urban trench showing a blue municipal water pipeline and flanged valve beneath city roads"
                  className="w-full h-[260px] sm:h-[320px] lg:h-[340px] object-cover"
                />
                <div className="absolute bottom-3 left-3 rounded-lg bg-[#061831]/85 backdrop-blur-sm border border-white/15 px-3 py-1.5 text-[11px] font-mono text-sky-200">
                  Underground Distribution Main · Simulated Ward Twin
                </div>
              </div>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
