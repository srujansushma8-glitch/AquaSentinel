"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSync } from "@/lib/sync-manager";
import { getStatusStyle } from "@/lib/formatters";

const WINDOWS: Array<"6h" | "24h" | "7d"> = ["6h", "24h", "7d"];

export function AnalyticsCharts() {
  const { bundle, analyticsWindow, setAnalyticsWindow } = useSync();
  const analytics = bundle?.analytics;
  const loss = analytics?.water_loss_metrics;

  return (
    <section aria-labelledby="analytics-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="analytics-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            Network Analytics &amp; Water-Loss Benchmarks
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Flow &amp; pressure trends, ward incident distribution, benchmark targets, and loss metrics (DEMO / SIMULATED)
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border p-1"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
          role="group"
          aria-label="Analytics time window"
        >
          {WINDOWS.map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setAnalyticsWindow(win)}
              className="rounded-md px-3 py-1 text-xs font-semibold uppercase transition-colors"
              style={{
                backgroundColor:
                  analyticsWindow === win ? "var(--accent-blue)" : "transparent",
                color: analyticsWindow === win ? "#ffffff" : "var(--text-secondary)",
              }}
            >
              {win}
            </button>
          ))}
        </div>
      </div>

      {/* Water-Loss Summary Strip */}
      {loss && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Active Loss Rate</span>
            <p className="mt-1 text-lg font-bold tabular-nums text-red-700">
              {loss.total_estimated_loss_lph.toLocaleString()} L/hr
            </p>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Projected 24h Loss</span>
            <p className="mt-1 text-lg font-bold tabular-nums text-[#06264B]">
              {loss.projected_daily_loss_liters.toLocaleString()} L/day
            </p>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Critical Incident Share</span>
            <p className="mt-1 text-lg font-bold tabular-nums text-amber-700">
              {loss.critical_share_pct.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Est. Recoverable Savings</span>
            <p className="mt-1 text-lg font-bold tabular-nums text-[#1675D1]">
              {loss.potential_savings_lph.toLocaleString()} L/hr
            </p>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#06264B]">
            Flow (L/s) &amp; Pressure (bar) Trend
          </h3>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={230}>
              <AreaChart
                data={analytics?.flow_pressure_series ?? []}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1675D1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1675D1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#56B8F5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#56B8F5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F4" />
                <XAxis dataKey="label" tick={{ fill: "#627D98", fontSize: 11 }} />
                <YAxis yAxisId="flow" tick={{ fill: "#627D98", fontSize: 11 }} />
                <YAxis yAxisId="pressure" orientation="right" tick={{ fill: "#627D98", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #DCE7F4",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                    color: "#06264B",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Area
                  yAxisId="flow"
                  type="monotone"
                  dataKey="avg_flow_lps"
                  name="Avg Flow (L/s)"
                  stroke="#1675D1"
                  fill="url(#flowGrad)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="pressure"
                  type="monotone"
                  dataKey="avg_pressure_bar"
                  name="Avg Pressure (bar)"
                  stroke="#56B8F5"
                  fill="url(#pressGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
        >
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#06264B]">
            Incident Severity by Ward
          </h3>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={230}>
              <BarChart
                data={analytics?.incident_trends ?? []}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F4" />
                <XAxis dataKey="bucket" tick={{ fill: "#627D98", fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#627D98", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #DCE7F4",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                    color: "#06264B",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="critical" name="Critical" stackId="a" fill="#ef4444" />
                <Bar dataKey="high" name="High" stackId="a" fill="#f59e0b" />
                <Bar dataKey="medium" name="Medium" stackId="a" fill="#38bdf8" />
                <Bar dataKey="low" name="Low" stackId="a" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Benchmark Comparison Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(analytics?.benchmarks ?? []).map((b) => (
          <div
            key={b.metric}
            className="rounded-xl border p-3.5 text-xs"
            style={{ backgroundColor: "var(--bg-inset)", borderColor: "var(--border-subtle)" }}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
                {b.metric}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                  b.status === "on_target" ? "normal" : "warning"
                )}`}
              >
                {b.status.replace("_", " ")}
              </span>
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="text-base font-bold">
                {b.current_value} {b.unit}
              </span>
              <span style={{ color: "var(--text-muted)" }}>
                Target: {b.benchmark_value} {b.unit}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
