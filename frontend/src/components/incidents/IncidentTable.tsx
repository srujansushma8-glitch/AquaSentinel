"use client";

import React, { useMemo, useState } from "react";
import { Eye, CheckSquare, Search } from "lucide-react";
import { useSync } from "@/lib/sync-manager";
import { formatDuration, getSeverityStyle, getStatusStyle } from "@/lib/formatters";

interface IncidentTableProps {
  onInspectIncident: (incidentId: string) => void;
}

export function IncidentTable({ onInspectIncident }: IncidentTableProps) {
  const { bundle, acknowledgeIncident } = useSync();
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const incidents = useMemo(() => bundle?.incidents.incidents ?? [], [bundle]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (severityFilter !== "all" && inc.severity !== severityFilter) return false;
      if (statusFilter !== "all" && inc.status !== statusFilter) return false;
      if (
        q &&
        !inc.title.toLowerCase().includes(q) &&
        !inc.ward_name.toLowerCase().includes(q) &&
        !inc.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [incidents, severityFilter, statusFilter, query]);

  return (
    <section aria-labelledby="incidents-heading" className="aqua-card aqua-section-isolated p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="incidents-heading" className="text-base font-semibold tracking-tight text-[#06264B]">
            Incident Management &amp; Leak Triage
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Suspected leak incidents ordered by equity priority rank with human-impact &amp; duration (DEMO / SIMULATED)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              id="incident-search"
              name="incidentSearch"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ward or title..."
              aria-label="Search incidents"
              className="rounded-lg border py-1.5 pl-8 pr-3 text-xs"
              style={{
                backgroundColor: "var(--bg-inset)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <select
            id="incident-severity-filter"
            name="severityFilter"
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            id="incident-status-filter"
            name="statusFilter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-xs"
            style={{
              backgroundColor: "var(--bg-inset)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="investigating">Investigating</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Leak incident queue"
        className="responsive-table-wrap rounded-xl border"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <table className="responsive-table text-left text-xs">
          <thead>
            <tr style={{ color: "var(--text-secondary)" }}>
              <th className="px-3 py-2.5 font-semibold">Rank</th>
              <th className="px-3 py-2.5 font-semibold">Incident</th>
              <th className="px-3 py-2.5 font-semibold">Severity</th>
              <th className="px-3 py-2.5 font-semibold">Ward</th>
              <th className="px-3 py-2.5 font-semibold">Likelihood</th>
              <th className="px-3 py-2.5 font-semibold">Human Impact</th>
              <th className="px-3 py-2.5 font-semibold">Priority</th>
              <th className="px-3 py-2.5 font-semibold">Duration</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-6 text-center" style={{ color: "var(--text-muted)" }}>
                  No incidents match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((inc) => (
                <tr
                  key={inc.id}
                  className="border-t transition-colors hover:bg-[#EAF4FC]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <td data-label="Rank" className="px-3 py-3 font-bold tabular-nums text-[#1675D1]">
                    #{inc.priority_rank ?? "—"}
                  </td>
                  <td data-label="Incident" className="px-3 py-3">
                    <p className="font-semibold text-[#06264B]">{inc.title}</p>
                    <p className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {inc.id} · Loss: {inc.estimated_loss_lph.toLocaleString()} L/hr
                    </p>
                  </td>
                  <td data-label="Severity" className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getSeverityStyle(
                        inc.severity
                      )}`}
                    >
                      {inc.severity}
                    </span>
                  </td>
                  <td data-label="Ward" className="px-3 py-3">
                    {inc.ward_name}
                  </td>
                  <td data-label="Likelihood" className="px-3 py-3 tabular-nums">
                    {(inc.leak_likelihood * 100).toFixed(0)}%
                  </td>
                  <td data-label="Human Impact" className="px-3 py-3 tabular-nums">
                    <span className="font-semibold">{inc.human_impact_score.toFixed(1)}</span>
                    <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {inc.affected_population.toLocaleString()} residents
                    </span>
                  </td>
                  <td data-label="Priority Score" className="px-3 py-3 font-bold tabular-nums text-[#1675D1]">
                    {inc.priority_score !== null ? inc.priority_score.toFixed(1) : "—"}
                  </td>
                  <td data-label="Duration" className="px-3 py-3 tabular-nums whitespace-nowrap">
                    {formatDuration(inc.duration_minutes)}
                  </td>
                  <td data-label="Status" className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getStatusStyle(
                        inc.status
                      )}`}
                    >
                      {inc.status}
                    </span>
                  </td>
                  <td data-label="Actions" className="px-3 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectIncident(inc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium hover:brightness-110"
                        style={{
                          backgroundColor: "var(--bg-inset)",
                          borderColor: "var(--border-strong)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <Eye className="h-3 w-3" />
                        <span>Details</span>
                      </button>
                      {inc.status === "active" && (
                        <button
                          type="button"
                          onClick={() =>
                            void acknowledgeIncident(
                              inc.id,
                              "acknowledged",
                              "Acknowledged from Incident Management queue."
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-white"
                          style={{ backgroundColor: "var(--accent-blue)" }}
                        >
                          <CheckSquare className="h-3 w-3" />
                          <span>Ack</span>
                        </button>
                      )}
                    </div>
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
