"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, GitBranch, Users } from "lucide-react";

const TEAM = [
  {
    initials: "SR",
    name: "Srujan",
    role: "Water Network Simulation, AI Intelligence & Frontend Showcase",
    skills: ["Python", "WNTR / EPANET", "NumPy & Pandas", "FastAPI", "Next.js & Framer Motion"],
    contributions: [
      "Built the 12-to-45 node 3-ward virtual water distribution simulator with seeded noise and pipe age/material diversity",
      "Implemented the explainable leak detection engine with valve-operation and demand-shift filtering",
      "Engineered the equity-aware priority scorer and FIFO vs. Largest-Leak-First benchmarking engine",
      "Designed and implemented the AquaSentinel landing experience and Google Maps pipeline visualization",
    ],
    branch: "feature/srujan-simulation-landing",
  },
  {
    initials: "SU",
    name: "Suchin",
    role: "Operations Backend, Offline Sync & Command Dashboard",
    skills: ["FastAPI", "SQLite WAL", "SQLAlchemy", "Next.js & TypeScript", "Leaflet & IndexedDB"],
    contributions: [
      "Architected the FastAPI REST backend with strict UTC ISO-8601 schemas and unified error envelopes",
      "Implemented dual-layer SQLite WAL outbox and browser IndexedDB offline-first synchronization",
      "Built the 8-module Operations Dashboard (Overview, Map, Live Monitoring, Incidents, Priorities, Repairs, Analytics, System)",
      "Coordinated the integration contract and SimulationAdapter boundary for seamless engine hydration",
    ],
    branch: "feature/suchin-backend-dashboard",
  },
];

export function TeamSection() {
  return (
    <section
      id="our-team"
      className="py-24 sm:py-28 bg-gradient-to-b from-[#0B1220] via-[#0B2A4A]/25 to-[#0B1220]"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
              <Users className="w-4 h-4" />
              About the Team
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built with clear ownership and{" "}
              <span className="text-[#1E90FF]">clean integration boundaries</span>
            </h2>
          </div>
          <Link
            href="/team"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors"
          >
            <span>View Team Ownership</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEAM.map((member, idx) => (
            <motion.div
              key={member.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="rounded-3xl bg-[#0F1D34]/85 border border-[#1E90FF]/25 p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1E90FF]/30 to-[#00D4FF]/15 border border-[#00D4FF]/40 flex items-center justify-center font-mono text-lg font-bold text-[#00D4FF]">
                    {member.initials}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{member.name}</h3>
                    <p className="text-sm text-[#00D4FF]">{member.role}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-5">
                  {member.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#0B1220] border border-[#1E90FF]/30 text-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <ul className="space-y-2.5 text-sm text-slate-300">
                  {member.contributions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-sky-400/15 flex items-center gap-2 text-xs font-mono text-slate-400">
                <GitBranch className="w-3.5 h-3.5 text-[#1E90FF]" />
                <span>{member.branch}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
