"use client";

import Link from "next/link";
import { ArrowRight, Buildings, Factory, GraduationCap, Users } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { SectionReveal } from "@/components/ui/AquaMotion";

const INCIDENT_COMPARISON = [
  {
    id: "INCIDENT A",
    category: "Larger Low-Impact Leak",
    title: "High-volume trunk leak in low-occupancy zone",
    ward: "Ward 3 Industrial Belt · Sample Ward (DEMO / SIMULATED)",
    badge: "Volume-Only Rank #1",
    aquaRank: "AquaSentinel Rank #2",
    score: 66.9,
    lossLps: "41.1 L/s",
    residents: "1,896",
    hospitals: 0,
    schools: 0,
    highlight: false,
    icon: Factory,
  },
  {
    id: "INCIDENT B",
    category: "High-Impact Smaller Leak",
    title: "Smaller feeder leak serving hospital and schools",
    ward: "Ward 2 Central Corridor · Sample Ward (DEMO / SIMULATED)",
    badge: "Volume-Only Rank #2",
    aquaRank: "AquaSentinel Rank #1",
    score: 87.2,
    lossLps: "27.9 L/s",
    residents: "5,177",
    hospitals: 1,
    schools: 2,
    highlight: true,
    icon: Buildings,
  },
];

export function EquityComparisonSection() {
  const { isAuthenticated } = useAuth();
  const impactHref = isAuthenticated
    ? "/impact"
    : `/login?next=${encodeURIComponent("/impact")}`;

  return (
    <section id="equity-impact" className="bg-white text-[#0A2342] py-14 sm:py-16 border-t border-[#E1ECF7]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <SectionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-[680px] space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                Equity-Based Prioritization
              </span>
              <span className="h-[1px] w-14 bg-[#BFD5EE]" aria-hidden="true" />
            </div>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#0A2342]">
              Human impact before raw volume alone
            </h2>
            <p className="text-sm sm:text-base text-[#475972]">
              Score ={" "}
              <span className="font-mono text-[#1B75FF] font-semibold">
                100 × (0.35R + 0.35I + 0.20W + 0.10D)
              </span>{" "}
              balancing leak severity, water loss, hospitals, schools, and
              residential communities (DEMO / SIMULATED).
            </p>
          </div>

          <Link
            href={impactHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#081F40] hover:bg-[#0F2E5C] px-5 py-2.5 text-sm font-medium text-white transition-colors shrink-0 self-start md:self-auto"
          >
            <span>Open Equity Explorer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {INCIDENT_COMPARISON.map((inc) => {
            const Icon = inc.icon;
            return (
              <SectionReveal key={inc.id}>
                <article
                  className={`h-full rounded-2xl p-6 border flex flex-col justify-between gap-5 ${
                    inc.highlight
                      ? "bg-[#081F40] border-[#1B75FF] text-white shadow-[0_14px_36px_rgba(8,31,64,0.18)]"
                      : "bg-[#F6F9FD] border-[#DCE7F4] text-[#0A2342]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          inc.highlight ? "bg-[#0D2B52] text-[#38BDF8]" : "bg-[#E4EFFB] text-[#1B75FF]"
                        }`}
                      >
                        <Icon className="w-5 h-5" weight="duotone" />
                      </div>
                      <div>
                        <span
                          className={`text-[11px] font-mono uppercase ${
                            inc.highlight ? "text-[#60A5FA]" : "text-[#1B75FF]"
                          }`}
                        >
                          DEMO / SIMULATED · {inc.category}
                        </span>
                        <h3 className="text-base font-semibold mt-0.5">{inc.title}</h3>
                        <p className={`text-xs ${inc.highlight ? "text-slate-300" : "text-[#526581]"}`}>
                          {inc.ward}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`text-[11px] block ${inc.highlight ? "text-slate-300" : "text-[#526581]"}`}>
                        Priority Score
                      </span>
                      <span className="text-2xl font-bold font-mono tabular-nums">
                        {inc.score}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-mono">
                    <span
                      className={`rounded-full px-3 py-1 border ${
                        inc.highlight
                          ? "bg-[#0D2B52] border-white/15 text-slate-200"
                          : "bg-white border-[#DCE7F4] text-[#475972]"
                      }`}
                    >
                      {inc.badge}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 font-semibold ${
                        inc.highlight
                          ? "bg-[#1B75FF] text-white"
                          : "bg-[#E4EFFB] text-[#0A2342]"
                      }`}
                    >
                      {inc.aquaRank}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div
                      className={`rounded-xl p-3 border ${
                        inc.highlight
                          ? "bg-[#061831] border-white/10"
                          : "bg-white border-[#DCE7F4]"
                      }`}
                    >
                      <span className={inc.highlight ? "text-slate-400" : "text-[#526581]"}>
                        Water Loss (Sim)
                      </span>
                      <p className="font-mono font-semibold text-sm mt-0.5">{inc.lossLps}</p>
                    </div>
                    <div
                      className={`rounded-xl p-3 border ${
                        inc.highlight
                          ? "bg-[#061831] border-white/10"
                          : "bg-white border-[#DCE7F4]"
                      }`}
                    >
                      <span className={`inline-flex items-center gap-1 ${inc.highlight ? "text-slate-400" : "text-[#526581]"}`}>
                        <Users className="w-3.5 h-3.5" /> Residents
                      </span>
                      <p className="font-mono font-semibold text-sm mt-0.5">{inc.residents}</p>
                    </div>
                    <div
                      className={`rounded-xl p-3 border ${
                        inc.highlight
                          ? "bg-[#061831] border-white/10"
                          : "bg-white border-[#DCE7F4]"
                      }`}
                    >
                      <span className={`inline-flex items-center gap-1 ${inc.highlight ? "text-slate-400" : "text-[#526581]"}`}>
                        <GraduationCap className="w-3.5 h-3.5" /> Critical Sites
                      </span>
                      <p className="font-mono font-semibold text-sm mt-0.5">
                        {inc.hospitals} Hosp · {inc.schools} Sch
                      </p>
                    </div>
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
