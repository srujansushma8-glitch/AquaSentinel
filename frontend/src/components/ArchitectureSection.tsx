"use client";

import Link from "next/link";
import {
  ArrowRight,
  Database,
  HardDrives,
  Layout,
  MapTrifold,
  Pulse,
  Stack,
} from "@phosphor-icons/react";
import { SectionReveal } from "@/components/ui/AquaMotion";

const TECH_MODULES = [
  {
    step: "01",
    title: "Python & WNTR/EPANET Simulation",
    detail:
      "Deterministic 12 to 45 node virtual municipal water networks with pipe materials, demand waves, and seeded sensor telemetry (DEMO / SIMULATED).",
    tech: "Python · WNTR · EPANET",
    icon: Database,
  },
  {
    step: "02",
    title: "Anomaly Detection & Priority Scoring",
    detail:
      "Pressure/flow residuals, Z-score confidence windows, and equity priority scoring across hospitals, schools, and residential communities.",
    tech: "NumPy · Pandas · Equity Scorer",
    icon: Pulse,
  },
  {
    step: "03",
    title: "FastAPI Backend",
    detail:
      "Versioned REST APIs, Pydantic validation, PBKDF2 SHA-256 session authentication, role-based access control, and SimulationAdapter integration.",
    tech: "FastAPI · Pydantic · RBAC",
    icon: Stack,
  },
  {
    step: "04",
    title: "SQLite Database & Offline Sync",
    detail:
      "SQLite WAL persistence paired with browser IndexedDB local outbox queuing and idempotent event replay on reconnection.",
    tech: "SQLite WAL · SQLAlchemy · IndexedDB",
    icon: HardDrives,
  },
  {
    step: "05",
    title: "Next.js & React Frontend",
    detail:
      "Responsive App Router operations console, telemetry dashboards, repair advisories, and role-scoped crew workflows.",
    tech: "Next.js 16 · React 19 · TypeScript",
    icon: Layout,
  },
  {
    step: "06",
    title: "Interactive GIS Network Visualization",
    detail:
      "Spatial pipeline mapping with Google Maps and Leaflet dark vector layers displaying ward boundaries and risk statuses.",
    tech: "Google Maps · Leaflet · Recharts",
    icon: MapTrifold,
  },
];

export function ArchitectureSection() {
  return (
    <section id="technology" className="bg-[#F6F9FD] text-[#0A2342] py-14 sm:py-16 border-t border-[#E1ECF7]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <SectionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-[680px] space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                Technology Behind AquaSentinel
              </span>
              <span className="h-[1px] w-14 bg-[#BFD5EE]" aria-hidden="true" />
            </div>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#0A2342]">
              Full-stack hydraulic and spatial engineering
            </h2>
            <p className="text-sm sm:text-base text-[#475972]">
              Six decoupled architecture layers linking WNTR hydraulic simulation,
              FastAPI security, SQLite offline synchronization, and GIS dashboards.
            </p>
          </div>

          <Link
            href="/technology"
            className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#EDF4FC] border border-[#CBD9EA] px-5 py-2.5 text-sm font-medium text-[#0A2342] shadow-sm transition-colors shrink-0 self-start md:self-auto"
          >
            <span>Inspect API Blueprint</span>
            <ArrowRight className="w-4 h-4 text-[#1B75FF]" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TECH_MODULES.map((stage) => {
            const Icon = stage.icon;
            return (
              <SectionReveal key={stage.title}>
                <article className="h-full rounded-2xl bg-white border border-[#DCE7F4] hover:border-[#1B75FF]/50 p-6 flex flex-col justify-between gap-4 shadow-[0_8px_24px_rgba(10,35,66,0.05)] transition-colors">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#E4EFFB] flex items-center justify-center text-[#1B75FF]">
                        <Icon className="w-5 h-5" weight="duotone" />
                      </div>
                      <span className="text-[11px] font-mono text-[#526581] bg-[#F4F8FD] border border-[#DCE7F4] rounded-full px-2.5 py-0.5">
                        LAYER {stage.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0A2342]">
                      {stage.title}
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#475972]">
                      {stage.detail}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#081F40] px-3 py-1.5 text-center">
                    <span className="text-[11px] font-mono text-[#60A5FA]">
                      {stage.tech}
                    </span>
                  </div>
                </article>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
