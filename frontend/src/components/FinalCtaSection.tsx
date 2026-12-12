"use client";

import Link from "next/link";
import { ArrowRight, Drop } from "@phosphor-icons/react";
import { DASHBOARD_ROUTE } from "@/lib/config";
import { SectionReveal } from "@/components/ui/AquaMotion";

export function FinalCtaSection() {
  return (
    <footer
      id="cta"
      className="bg-[#0B1220] border-t border-[#1E90FF]/20 pt-20 pb-12"
    >
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 space-y-12">
        <SectionReveal>
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/35 p-8 sm:p-12 text-center space-y-6">
            <div className="max-w-[680px] mx-auto space-y-4">
              <h2 className="heading-3 sm:heading-2 text-white">
                Protecting every drop.{" "}
                <span className="text-[#00D4FF]">Prioritizing every life.</span>
              </h2>
              <p className="body-3 text-slate-300">
                Smarter monitoring. Fairer priorities. More reliable water
                infrastructure decisions.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href={DASHBOARD_ROUTE}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-4 py-3 button-md text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
              >
                <span>See it in action</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/live-map"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F1A2E] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-3 button-sm text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
              >
                <span>Open live map</span>
              </Link>
            </div>
          </div>
        </SectionReveal>

        <div className="rounded-2xl bg-[#0F1A2E] border border-[#1E90FF]/20 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2 title-2">
              <Drop className="w-5 h-5 text-[#00D4FF]" weight="fill" />
              <span className="text-white font-semibold">Aqua</span>
              <span className="text-[#1E90FF] font-semibold">Sentinel</span>
            </div>
            <p className="body-6 text-slate-400 max-w-md">
              Software based water infrastructure intelligence hackathon
              prototype uniting WNTR hydraulic simulation, residual leak
              detection, equity weighted prioritization, and offline replay.
            </p>
            <p className="caption-5 text-slate-500">
              Disclaimer: All wards, populations, and pipe readings are software
              simulated demo data and do not represent live Bengaluru utility sensors.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <p className="caption-3 font-mono uppercase tracking-wider text-white">
              Operations Console
            </p>
            <ul className="space-y-2 caption-2 text-slate-400">
              <li><Link href="/dashboard" className="hover:text-[#00D4FF]">Command Dashboard</Link></li>
              <li><Link href="/live-map" className="hover:text-[#00D4FF]">Live Leak Map</Link></li>
              <li><Link href="/impact" className="hover:text-[#00D4FF]">Equity and Impact</Link></li>
              <li><Link href="/repairs" className="hover:text-[#00D4FF]">Repair Priority Queue</Link></li>
              <li><Link href="/sensors" className="hover:text-[#00D4FF]">Sensors and Offline Sync</Link></li>
              <li><Link href="/field" className="hover:text-[#00D4FF]">Field Crew Console</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="caption-3 font-mono uppercase tracking-wider text-white">
              Platform &amp; Governance
            </p>
            <ul className="space-y-2 caption-2 text-slate-400">
              <li><Link href="/about" className="hover:text-[#00D4FF]">About AquaSentinel</Link></li>
              <li><Link href="/features" className="hover:text-[#00D4FF]">Key Capabilities</Link></li>
              <li><Link href="/technology" className="hover:text-[#00D4FF]">Technology Architecture</Link></li>
              <li><Link href="/team" className="hover:text-[#00D4FF]">Our Team</Link></li>
              <li><Link href="/privacy" className="hover:text-[#00D4FF]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#00D4FF]">Terms of Evaluation</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
