"use client";

import React, { useMemo } from "react";
import { Award, MapPin, ShieldAlert, Timer, Wrench } from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { getStatusStyle } from "@/lib/formatters";

export function RecommendationsPanel() {
  const { bundle } = useSync();
  const data = bundle?.recommendations;
  const items = useMemo(() => data?.recommendations ?? [], [data]);

  return (
    <section aria-labelledby="repairs-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="repairs-heading" className="text-base font-semibold tracking-tight">
            6 · Repair Team Recommendations
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Skill compatibility, availability status, and distance-based repair planning guidance
          </p>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: "var(--accent-blue-soft)",
            borderColor: "var(--border-strong)",
            color: "var(--accent-sky)",
          }}
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Advisory Only · Non-Dispatched
        </span>
      </div>

      {data?.advisory_notice && (
        <div
          className="mb-4 rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: "var(--bg-inset)",
            borderColor: "var(--border-strong)",
            color: "var(--text-secondary)",
          }}
        >
          <strong>Decision-Support Notice:</strong> {data.advisory_notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((rec) => (
          <article
            key={rec.id}
            className="flex flex-col justify-between gap-3 rounded-xl border p-4"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                    Priority #{rec.priority_rank ?? "—"} · {rec.ward_name}
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold">{rec.team_name}</h3>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Target: {rec.incident_title}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                    rec.availability_status
                  )}`}
                >
                  {rec.availability_status.replace("_", " ")}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Award className="h-3 w-3 text-cyan-400" />
                    Skill Match
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums">
                    {(rec.skill_match_score * 100).toFixed(0)}%
                  </span>
                </div>

                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <MapPin className="h-3 w-3 text-sky-400" />
                    Distance
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums">
                    {rec.distance_km.toFixed(1)} km
                  </span>
                </div>

                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Timer className="h-3 w-3 text-amber-400" />
                    Est. ETA
                  </span>
                  <span className="mt-0.5 block font-bold tabular-nums">
                    {rec.estimated_eta_min} min
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t pt-2.5 text-xs" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1" style={{ color: "var(--text-secondary)" }}>
                  <Wrench className="h-3.5 w-3.5 text-sky-400" />
                  Specialty: {rec.specialty.replaceAll("_", " ")}
                </span>
                <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {rec.advisory_only ? "Recommended (No Auto-Dispatch)" : "Assigned"}
                </span>
              </div>
              <p style={{ color: "var(--text-muted)" }}>{rec.rationale}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
