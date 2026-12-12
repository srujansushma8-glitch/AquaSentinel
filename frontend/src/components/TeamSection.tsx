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
      "Built the 12 to 45 node three-ward virtual water distribution simulator with seeded noise",
      "Implemented explainable leak detection with scheduled valve and demand-shift filtering",
      "Engineered the equity priority scorer and FIFO vs. Largest Leak First benchmark engine",
      "Designed the AquaSentinel landing experience, subpages, and GIS pipeline layers",
    ],
    branch: "feature/srujan_simulation_landing",
  },
  {
    initials: "SU",
    name: "Suchin",
    role: "Operations Backend, Offline Sync & Command Dashboard",
    skills: ["FastAPI", "SQLite WAL", "SQLAlchemy", "TypeScript", "IndexedDB"],
    contributions: [
      "Architected the FastAPI REST backend with UTC ISO-8601 contracts and PBKDF2 RBAC auth",
      "Implemented dual-layer SQLite WAL outbox and browser IndexedDB offline synchronization",
      "Built the operational dashboard modules and interactive Leaflet pipeline map",
      "Coordinated the SimulationAdapter contract for hydraulic engine integration",
    ],
    branch: "feature/suchin_backend_dashboard",
  },
];

export function TeamSection() {
  return (
    <section id="our-team" className="bg-white text-[#0A2342] py-14 sm:py-16 border-t border-[#E1ECF7]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <SectionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-[680px] space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                <Users className="w-4 h-4" weight="duotone" />
                Our Team
              </span>
              <span className="h-[1px] w-14 bg-[#BFD5EE]" aria-hidden="true" />
            </div>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#0A2342]">
              Built with clear module ownership and API contracts
            </h2>
          </div>

          <Link
            href="/team"
            className="inline-flex items-center gap-2 rounded-full bg-[#F6F9FD] hover:bg-[#E4EFFB] border border-[#CBD9EA] px-5 py-2.5 text-sm font-medium text-[#0A2342] transition-colors shrink-0 self-start md:self-auto"
          >
            <span>View Team Architecture</span>
            <ArrowRight className="w-4 h-4 text-[#1B75FF]" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEAM.map((member, idx) => (
            <SectionReveal key={member.name} delay={idx * 0.06}>
              <article className="h-full rounded-2xl bg-[#F6F9FD] border border-[#DCE7F4] p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#081F40] text-[#38BDF8] flex items-center justify-center font-mono font-bold text-base">
                      {member.initials}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#0A2342]">{member.name}</h3>
                      <p className="text-xs sm:text-sm font-medium text-[#1B75FF]">{member.role}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white border border-[#DCE7F4] text-[#475972]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <ul className="space-y-2 text-xs sm:text-sm text-[#475972]">
                    {member.contributions.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1B75FF] mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-white border border-[#DCE7F4] px-4 py-2.5 flex items-center gap-2 text-xs font-mono text-[#526581]">
                  <GitBranch className="w-4 h-4 text-[#1B75FF]" />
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
