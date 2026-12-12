"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Gauge, Waves } from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime, getStatusStyle } from "@/lib/formatters";

export function LiveMonitoringPanel() {
  const { bundle } = useSync();
  const [selectedWard, setSelectedWard] = useState<string>("all");
  const [abnormalOnly, setAbnormalOnly] = useState<boolean>(false);

  const nodes = useMemo(() => bundle?.sensors.nodes ?? [], [bundle]);
  const wards = useMemo(() => bundle?.wards.wards ?? [], [bundle]);
  const readings = useMemo(() => bundle?.readings.readings ?? [], [bundle]);

  const filteredReadings = useMemo(() => {
    return readings
      .filter((r) => (selectedWard === "all" ? true : r.ward_id === selectedWard))
      .filter((r) => (abnormalOnly ? r.is_abnormal : true))
      .slice(0, 24);
  }, [readings, selectedWard, abnormalOnly]);

  const filteredNodes = useMemo(() => {
    return nodes
      .filter((n) => (selectedWard === "all" ? true : n.ward_id === selectedWard))
      .filter((n) => (abnormalOnly ? Boolean(n.latest_reading?.is_abnormal) : true));
  }, [nodes, selectedWard, abnormalOnly]);

  return (
    <section aria-labelledby="monitoring-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="monitoring-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            Live Sensor Monitoring
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Chronological flow rate (L/s), pressure (bar), sensor connectivity, and abnormal flags (DEMO / SIMULATED)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="monitoring-ward-filter">
            Filter by ward
          </label>
          <select
            id="monitoring-ward-filter"
            name="monitoringWardFilter"
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All Wards ({wards.length})</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} · {w.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAbnormalOnly((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: abnormalOnly ? "var(--status-critical-soft)" : "var(--bg-inset)",
              borderColor: abnormalOnly ? "var(--border-critical)" : "var(--border-subtle)",
              color: abnormalOnly ? "#B91C1C" : "var(--text-secondary)",
            }}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{abnormalOnly ? "Showing Abnormal Only" : "Abnormal Filter"}</span>
          </button>
        </div>
      </div>

      {/* Node Live Telemetry Strip */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filteredNodes.slice(0, 8).map((node) => {
          const latest = node.latest_reading;
          const isAbnormal = latest?.is_abnormal ?? false;
          return (
            <div
              key={node.id}
              className="rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: isAbnormal ? "var(--border-critical)" : "var(--border-subtle)",
              }}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{node.name}</p>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {node.ward_name} · {node.node_type}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                    node.sensor_status
                  )}`}
                >
                  {node.sensor_status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Waves className="h-3 w-3 text-[#1675D1]" />
                    Flow
                  </span>
                  <span className="mt-0.5 block font-semibold tabular-nums text-[#06264B]">
                    {latest ? `${latest.flow_lps.toFixed(1)} L/s` : "No signal"}
                  </span>
                </div>

                <div
                  className="rounded-lg p-2"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <Gauge className="h-3 w-3 text-[#1675D1]" />
                    Pressure
                  </span>
                  <span
                    className={`mt-0.5 block font-semibold tabular-nums ${
                      isAbnormal ? "text-red-700" : "text-[#06264B]"
                    }`}
                  >
                    {latest ? `${latest.pressure_bar.toFixed(2)} bar` : "No signal"}
                  </span>
                </div>
              </div>

              {isAbnormal && latest?.anomaly_reason && (
                <p className="mt-2 line-clamp-2 text-[11px] font-medium text-amber-800">
                  Alert: {latest.anomaly_reason}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Chronological Readings Stream */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Live sensor readings stream"
        className="responsive-table-wrap aqua-scroll max-h-80 rounded-xl border"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <table className="responsive-table text-left text-xs">
          <thead>
            <tr style={{ color: "var(--text-secondary)" }}>
              <th className="px-3 py-2.5 font-semibold">Observed (Local)</th>
              <th className="px-3 py-2.5 font-semibold">Node</th>
              <th className="px-3 py-2.5 font-semibold">Flow (L/s)</th>
              <th className="px-3 py-2.5 font-semibold">Pressure (bar)</th>
              <th className="px-3 py-2.5 font-semibold">State</th>
              <th className="px-3 py-2.5 font-semibold">Anomaly Indicator</th>
            </tr>
          </thead>
          <tbody>
            {filteredReadings.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center" style={{ color: "var(--text-muted)" }}>
                  No telemetry readings match the current filter.
                </td>
              </tr>
            ) : (
              filteredReadings.map((r) => (
                <tr
                  key={r.event_id}
                  className="border-t transition-colors hover:bg-[#EAF4FC]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <td data-label="Observed" className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                    {formatShortTime(r.observed_at)}
                  </td>
                  <td data-label="Node" className="px-3 py-2.5 font-medium">
                    {r.node_name}
                  </td>
                  <td data-label="Flow" className="px-3 py-2.5 tabular-nums">
                    {r.flow_lps.toFixed(2)}
                  </td>
                  <td data-label="Pressure" className="px-3 py-2.5 tabular-nums">
                    {r.pressure_bar.toFixed(2)}
                  </td>
                  <td data-label="State" className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                        r.status
                      )}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td data-label="Indicator" className="px-3 py-2.5">
                    {r.is_abnormal ? (
                      <span className="text-amber-800 font-medium">
                        {r.anomaly_reason ?? "Abnormal reading threshold"}
                      </span>
                    ) : (
                      <span style={{ color: "var(--text-muted)" }}>Within envelope</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
