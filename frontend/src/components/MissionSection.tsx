"use client";

import Link from "next/link";
import { ArrowRight, Compass, ShieldCheck } from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";
import { AquaSentinelLogo } from "@/components/ui/AquaSentinelLogo";

const INFRASTRUCTURE_PILLARS = [
  {
    tag: "Underground Infrastructure",
    title: "Subsurface Distribution Mains",
    image: "/images/underground-pipeline-trench.jpg",
    alt: "Excavated urban trench showing a buried blue municipal water pipeline and flanged gate valve",
    description:
      "Continuously modeling buried municipal feeders and joint segments to detect hidden seepage and head-pressure drops beneath city streets.",
  },
  {
    tag: "Water Pipeline & Valves",
    title: "Pumping & Valve Galleries",
    image: "/images/industrial-pipeline.jpg",
    alt: "Pressurized municipal water pipeline manifold with motorized control valves and pressure sensors",
    description:
      "Distinguishing intentional valve throttling and scheduled pump shifts from abnormal flow divergence inside critical trunk corridors.",
  },
  {
    tag: "Water Treatment Continuity",
    title: "Treatment to Neighborhood Tap",
    image: "/images/water-treatment-plant.jpg",
    alt: "Aerial view of a municipal drinking water treatment plant with circular clarifier basins and filtration buildings",
    description:
      "Safeguarding treated potable water across every ward so clean supply reaches hospitals, schools, and homes instead of leaking underground.",
  },
];

export function MissionSection() {
  return (
    <section id="mission" className="py-24 bg-[#0B1220] border-y border-[#1E90FF]/15">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-12">
        <SectionReveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Compass className="w-4 h-4" weight="duotone" />
              <span>Platform Overview &amp; Our Mission</span>
            </div>

            <h2 className="heading-3 sm:heading-2 text-white max-w-[680px]">
              Building smarter, more reliable, and{" "}
              <span className="text-[#00D4FF]">equitable water infrastructure</span>
            </h2>

            <p className="body-3 text-slate-300 max-w-[680px]">
              AquaSentinel is a dedicated water infrastructure intelligence platform
              built around one core mission: helping municipal water teams detect
              hidden pipeline losses sooner, predict vulnerable segments, and direct
              repairs toward the communities and essential institutions that depend
              on uninterrupted supply.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4">
            <div className="rounded-xl bg-[#13213A] border border-[#1E90FF]/30 p-4 space-y-1.5 max-w-md w-full">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 caption-3 font-mono text-[#22C55E]">
                  <ShieldCheck className="w-4 h-4" weight="duotone" />
                  <span>DEMO / SIMULATED PLATFORM</span>
                </span>
                <AquaSentinelLogo variant="icon" size="xs" />
              </div>
              <p className="caption-4 text-slate-300">
                All network models, wards, and telemetry streams in this prototype
                are software-simulated for transparent engineering evaluation.
              </p>
            </div>

            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2.5 button-sm text-white motion-aqua-hover shrink-0"
            >
              <span>Read our mission charter</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </SectionReveal>

        {/* Three Water Infrastructure Imagery Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {INFRASTRUCTURE_PILLARS.map((card, idx) => (
            <SectionReveal key={card.title} delay={idx * 0.08}>
              <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 hover:border-[#00D4FF]/55 overflow-hidden flex flex-col justify-between motion-aqua-hover">
                <div className="relative h-56 overflow-hidden border-b border-[#1E90FF]/20">
                  <img
                    src={card.image}
                    alt={card.alt}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded-lg bg-[#0B1220]/90 border border-[#00D4FF]/40 px-3 py-1 caption-4 font-mono text-[#00D4FF]">
                    {card.tag}
                  </span>
                </div>

                <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="heading-6 text-white">{card.title}</h3>
                    <p className="body-6 text-slate-300">{card.description}</p>
                  </div>
                  <div className="pt-4">
                    <span className="caption-5 font-mono text-slate-400">
                      Water Infrastructure Focus · Decision Support
                    </span>
                  </div>
                </div>
              </article>
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
