"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info, Scale } from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { getSeverityStyle } from "@/lib/formatters";

export function PriorityAnalysisPanel() {
  const { bundle } = useSync();
  const priorities = useMemo(() => bundle?.priorities.priorities ?? [], [bundle]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeItem = useMemo(() => {
    if (selectedId) {
      const match = priorities.find((p) => p.incident_id === selectedId);
      if (match) return match;
    }
    return priorities[0] ?? null;
  }, [priorities, selectedId]);

  const comparisonChartData = useMemo(() => {
    return priorities.map((p) => {
      const lookup = new Map(p.comparison_methods.map((m) => [m.method, m.score]));
      return {
        name: `#${p.priority_rank} ${p.ward_name.split(" ")[0]}`,
        "Equity Model": lookup.get("equity_weighted") ?? p.priority_score,
        "Volume Loss Only": lookup.get("flow_loss_only") ?? 0,
        "Severity Only": lookup.get("severity_only") ?? 0,
      };
    });
  }, [priorities]);

  const breakdownBars = activeItem
    ? [
        {
          label: "Vulnerable Population",
          value: activeItem.equity_breakdown.vulnerable_population_score,
          color: "#00d4ff",
        },
        {
          label: "Critical Facilities",
          value: activeItem.equity_breakdown.critical_facilities_score,
          color: "#38bdf8",
        },
        {
          label: "Water Scarcity Exposure",
          value: activeItem.equity_breakdown.water_scarcity_exposure,
          color: "#2563eb",
        },
        {
          label: "Hydraulic Loss Severity",
          value: activeItem.equity_breakdown.hydraulic_loss_severity,
          color: "#f59e0b",
        },
      ]
    : [];

  return (
    <section aria-labelledby="priority-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="priority-heading" className="text-base font-semibold tracking-tight">
            5 · Equity-Based Priority Analysis
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Scoring model:{" "}
            <code className="text-sky-300">
              {bundle?.priorities.scoring_model ?? "srujan-equity-v1"}
            </code>{" "}
            — consumed directly from Srujan&apos;s intelligence output without client recalculation
          </p>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs text-cyan-300"
          style={{
            backgroundColor: "var(--accent-cyan-soft)",
            borderColor: "var(--border-strong)",
          }}
        >
          <Scale className="h-3.5 w-3.5" />
          Human-Impact Weighted Ranking
        </span>
      </div>

      {/* Incident Selector Pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {priorities.map((p) => {
          const isActive = activeItem?.incident_id === p.incident_id;
          return (
            <button
              key={p.incident_id}
              type="button"
              onClick={() => setSelectedId(p.incident_id)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors"
              style={{
                backgroundColor: isActive ? "var(--accent-blue-soft)" : "var(--bg-inset)",
                borderColor: isActive ? "var(--accent-cyan)" : "var(--border-subtle)",
              }}
            >
              <span className="font-bold tabular-nums text-cyan-300">#{p.priority_rank}</span>
              <span className="font-medium">{p.ward_name}</span>
              <span className="rounded bg-slate-900/70 px-1.5 py-0.5 tabular-nums text-[11px] font-semibold">
                {p.priority_score.toFixed(1)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Equity Score Breakdown & Rationale */}
        {activeItem && (
          <div
            className="flex flex-col justify-between gap-4 rounded-xl border p-4"
            style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                    Rank #{activeItem.priority_rank} · {activeItem.ward_name}
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold">{activeItem.incident_title}</h3>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getSeverityStyle(
                    activeItem.severity
                  )}`}
                >
                  {activeItem.severity}
                </span>
              </div>

              <div className="space-y-3">
                {breakdownBars.map((item) => {
                  const pct = Math.min(100, (item.value / 35) * 100);
                  return (
                    <div key={item.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span style={{ color: "var(--text-secondary)" }}>{item.label}</span>
                        <span className="font-semibold tabular-nums">
                          {item.value.toFixed(1)} pts
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-lg border p-3 text-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
              }}
            >
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-sky-300">
                <Info className="h-3.5 w-3.5" />
                <span>Why Prioritized #{activeItem.priority_rank}</span>
              </div>
              <p style={{ color: "var(--text-secondary)" }}>{activeItem.rationale}</p>
            </div>
          </div>
        )}

        {/* Approach Comparison Chart + Table */}
        <div
          className="flex flex-col gap-4 rounded-xl border p-4"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Prioritization Method Comparison
            </h3>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Equity-weighted ranking vs raw volume-loss and hydraulic-severity ordering
            </p>
          </div>

          <div className="h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={200}>
              <BarChart data={comparisonChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" />
                <XAxis dataKey="name" tick={{ fill: "#a8bddc", fontSize: 11 }} />
                <YAxis tick={{ fill: "#a8bddc", fontSize: 11 }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1730",
                    border: "1px solid rgba(56,189,248,0.3)",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="Equity Model" fill="#00d4ff" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Volume Loss Only" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Severity Only" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {activeItem && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeItem.comparison_methods.map((method) => (
                <div
                  key={method.method}
                  className="rounded-lg border p-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor:
                      method.method === "equity_weighted"
                        ? "var(--accent-cyan)"
                        : "var(--border-subtle)",
                  }}
                >
                  <span className="block truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {method.label}
                  </span>
                  <div className="mt-1 flex items-baseline justify-between tabular-nums">
                    <span className="font-bold text-slate-100">{method.score.toFixed(1)}</span>
                    <span className="text-[11px] font-semibold text-sky-300">
                      Rank #{method.rank}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
