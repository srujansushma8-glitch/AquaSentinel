"use client";

import { motion } from "framer-motion";
import { Users, GitBranch } from "lucide-react";

const TEAM = [
  {
    initials: "SR",
    name: "Srujan",
    role: "Simulation, AI Detection & Landing Experience",
    ownership: [
      "WNTR / EPANET 3-ward water network simulation (12 → 45 nodes)",
      "Explainable residual leak detection & valve/demand filtering",
      "Equity-aware prioritization & FIFO / Largest-Leak benchmarking",
      "Animated Next.js + Framer Motion landing showcase",
    ],
    branch: "feature/srujan-simulation-landing",
  },
  {
    initials: "SU",
    name: "Suchin",
    role: "Operations Dashboard & Platform Integration",
    ownership: [
      "Interactive operations command dashboard at /dashboard",
      "Real-time alert triage & incident response workflows",
      "Shared API contract consumption & deployment orchestration",
      "Unified navy/cyan design system integration",
    ],
    branch: "dashboard-integration",
  },
];

export function TeamSection() {
  return (
    <section
      id="team"
      className="py-24 sm:py-28 bg-gradient-to-b from-abyss via-navy/80 to-abyss"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mb-14"
        >
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-aqua-400 mb-3">
            <Users className="w-4 h-4" />
            Our Team
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Engineered with clear ownership and{" "}
            <span className="text-aqua-300">clean integration contracts.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEAM.map((member, idx) => (
            <motion.div
              key={member.name}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.1 }}
              className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-aqua-400/25 to-sky-500/15 border border-aqua-400/35 flex items-center justify-center font-mono text-lg font-bold text-aqua-200">
                    {member.initials}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {member.name}
                    </h3>
                    <p className="text-sm text-aqua-300">{member.role}</p>
                  </div>
                </div>

                <ul className="space-y-2.5 text-sm text-slate-300 mb-6">
                  {member.ownership.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-aqua-400 mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-sky-400/15 flex items-center gap-2 text-xs font-mono text-slate-400">
                <GitBranch className="w-3.5 h-3.5 text-aqua-400" />
                <span>{member.branch}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
