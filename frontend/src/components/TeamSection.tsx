"use client";

import Link from "next/link";
import { ArrowRight, GitBranch, Users } from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const TEAM = [
  {
    initials: "SR",
    name: "Srujan",
    role: "Water Network Simulation, Leak Intelligence & Frontend UI",
    skills: ["Python", "WNTR / EPANET", "NumPy & Pandas", "FastAPI", "Next.js"],
    contributions: [
      "Built the 12 to 45 node three ward virtual water distribution simulator with seeded noise",
      "Implemented explainable leak detection with scheduled valve and demand shift filtering",
      "Engineered the equity priority scorer and FIFO vs Largest Leak First benchmark engine",
      "Redesigned the AquaSentinel landing experience, subpages, and Google Maps pipeline view",
    ],
    branch: "feature/srujan_simulation_landing",
  },
  {
    initials: "SU",
    name: "Suchin",
    role: "Operations Backend, Offline Sync & Command Dashboard",
    skills: ["FastAPI", "SQLite WAL", "SQLAlchemy", "TypeScript", "IndexedDB"],
    contributions: [
      "Architected the FastAPI REST backend with UTC ISO 8601 contracts and error envelopes",
      "Implemented dual layer SQLite WAL outbox and browser IndexedDB offline synchronization",
      "Built the eight module Operations Dashboard and interactive Leaflet map",
      "Coordinated the SimulationAdapter contract for seamless hydraulic engine hydration",
    ],
    branch: "feature/suchin_backend_dashboard",
  },
];

export function TeamSection() {
  return (
    <section id="our-team" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-[680px] space-y-3">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Users className="w-4 h-4" weight="duotone" />
              <span>About the Team</span>
            </div>
            <h2 className="heading-3 text-white">
              Built with clear module ownership and clean API boundaries
            </h2>
          </div>

          <Link
            href="/team"
            className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white motion-aqua-hover shrink-0"
          >
            <span>View team architecture</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEAM.map((member, idx) => (
            <SectionReveal key={member.name} delay={idx * 0.08}>
              <article className="h-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#00D4FF]/40 flex items-center justify-center font-mono title-2 text-[#00D4FF]">
                      {member.initials}
                    </div>
                    <div>
                      <h3 className="heading-6 text-white">{member.name}</h3>
                      <p className="body-5 text-[#00D4FF]">{member.role}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="caption-4 font-mono px-3 py-1 rounded-full bg-[#0F1A2E] border border-[#1E90FF]/30 text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <ul className="space-y-2 body-6 text-slate-300">
                    {member.contributions.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00D4FF] mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 px-4 py-3 flex items-center gap-2 caption-4 font-mono text-slate-400">
                  <GitBranch className="w-4 h-4 text-[#1E90FF]" />
                  <span>{member.branch}</span>
                </div>
              </article>
            </SectionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
