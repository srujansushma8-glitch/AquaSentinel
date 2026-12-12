"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Droplet } from "lucide-react";
import { DASHBOARD_ROUTE } from "@/lib/config";

export function FinalCtaSection() {
  return (
    <footer id="cta" className="relative pt-20 pb-12 bg-[#0B1220] border-t border-[#1E90FF]/15">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Section 10: Final Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl bg-gradient-to-br from-[#0F1D34] via-[#0B2A4A]/70 to-[#0B1220] border border-[#1E90FF]/35 p-8 sm:p-12 lg:p-14 text-center overflow-hidden shadow-[0_24px_60px_rgba(2,8,20,0.75)]"
        >
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
              Protecting Every Drop.{" "}
              <span className="text-[#00D4FF]">Prioritizing Every Life.</span>
            </h2>
            <p className="text-slate-200 text-base sm:text-lg">
              Smarter monitoring. Fairer priorities. More reliable water
              infrastructure.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <Link
                href={DASHBOARD_ROUTE}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] hover:from-[#339CFF] hover:to-[#00D4FF] text-white font-bold text-sm sm:text-base shadow-[0_0_28px_rgba(30,144,255,0.45)] transition-all"
              >
                <span>Explore AquaSentinel</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/live-map"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0B1220]/80 border border-sky-400/30 hover:border-[#00D4FF] text-white font-semibold text-sm sm:text-base transition"
              >
                Open Live Map
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Professional Multi-Column Footer */}
        <div className="mt-14 pt-10 border-t border-sky-400/15 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs text-slate-400">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-base font-bold">
              <Droplet className="w-5 h-5 text-[#1E90FF]" />
              <span className="text-white">Aqua</span>
              <span className="text-[#1E90FF] -ml-2">Sentinel</span>
            </div>
            <p className="leading-relaxed max-w-md">
              Software-based water infrastructure intelligence hackathon
              prototype combining WNTR/EPANET hydraulic simulation, residual leak
              detection, equity-weighted prioritization, and offline-first sync.
            </p>
            <p className="text-[11px] text-slate-500">
              Disclaimer: All network topologies, wards, populations, and
              sensor readings are software-simulated demo data and do not
              represent actual physical Bengaluru municipal sensors.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
              Platform Pages
            </p>
            <ul className="space-y-1.5">
              <li><Link href="/dashboard" className="hover:text-[#00D4FF]">Operations Dashboard</Link></li>
              <li><Link href="/live-map" className="hover:text-[#00D4FF]">Live Pipeline Map</Link></li>
              <li><Link href="/impact" className="hover:text-[#00D4FF]">Equity Impact Analysis</Link></li>
              <li><Link href="/repairs" className="hover:text-[#00D4FF]">Repair Advisories</Link></li>
              <li><Link href="/sensors" className="hover:text-[#00D4FF]">Sensors &amp; Offline Sync</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="font-semibold text-white uppercase tracking-wider text-[11px]">
              Architecture &amp; Project
            </p>
            <ul className="space-y-1.5">
              <li><Link href="/about" className="hover:text-[#00D4FF]">About AquaSentinel</Link></li>
              <li><Link href="/features" className="hover:text-[#00D4FF]">Key Features</Link></li>
              <li><Link href="/technology" className="hover:text-[#00D4FF]">Technology Architecture</Link></li>
              <li><Link href="/team" className="hover:text-[#00D4FF]">Our Team (Srujan &amp; Suchin)</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
