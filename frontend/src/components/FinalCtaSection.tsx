"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Droplets } from "lucide-react";
import { DASHBOARD_ROUTE } from "@/lib/config";

export function FinalCtaSection() {
  return (
    <footer id="cta" className="relative pt-20 pb-12 bg-abyss overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65 }}
          className="relative glass-panel rounded-3xl p-8 sm:p-12 lg:p-14 overflow-hidden text-center"
        >
          {/* Ambient Water Glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[36rem] h-56 rounded-full bg-aqua-500/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-aqua-500/10 border border-aqua-400/25 text-aqua-300 text-xs font-mono uppercase tracking-wider mb-5">
              <Droplets className="w-3.5 h-3.5" />
              Ready for Operations
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight mb-4">
              Keep vital water moving to the communities that need it most.
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-8">
              Explore live simulated network telemetry, inspect explainable
              leak alerts, and test equity-weighted crew dispatch in the
              AquaSentinel Operations Dashboard.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href={DASHBOARD_ROUTE}
                className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-gradient-to-r from-aqua-500 to-sky-400 hover:from-aqua-400 hover:to-sky-300 text-abyss font-bold text-sm sm:text-base shadow-xl shadow-aqua-500/25 transition-all"
              >
                Launch Operations Dashboard
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-sky-400/25 hover:border-aqua-400/50 text-slate-200 font-semibold text-sm sm:text-base transition"
              >
                Review Network Model
              </a>
            </div>
          </div>
        </motion.div>

        {/* Footer Metadata & Synthetic Data Disclaimer */}
        <div className="mt-12 pt-8 border-t border-sky-400/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <span className="w-2 h-2 rounded-full bg-aqua-400" />
            AquaSentinel • Predict. Prioritize. Protect.
          </div>
          <p className="max-w-2xl leading-relaxed">
            Disclaimer: All network topologies, ward names, pressure/flow
            telemetry, and facility counts are software-generated synthetic
            simulations and do not represent an actual Bengaluru municipal water
            network.
          </p>
        </div>
      </div>
    </footer>
  );
}
