"use client";

import React from "react";
import {
  Broadcast,
  Drop,
  Pulse,
  ShieldWarning,
  WarningOctagon,
} from "@phosphor-icons/react";
import { useSync } from "@/lib/sync-manager";

export function OverviewCards() {
  const { bundle, connectivityState, totalPendingEvents } = useSync();

  const summary = bundle?.sensors.summary;
  const incidents = bundle?.incidents;
  const waterLoss = bundle?.analytics.water_loss_metrics;
  const isOnline = connectivityState === "online";
  const openIncidentsCount = incidents
    ? incidents.incidents.filter((inc) => inc.status !== "resolved").length
    : 0;

  const cards = [
    {
      label: "Monitored Nodes",
      value: summary ? String(summary.total_nodes) : "—",
      sub: summary
        ? `${summary.online_nodes} online · ${summary.degraded_nodes} degraded · ${summary.offline_nodes} offline`
        : "Loading telemetry...",
      icon: Broadcast,
      accent: "var(--accent-cyan)",
      softBg: "var(--accent-cyan-soft)",
    },
    {
      label: "Active Suspected Leaks",
      value: incidents ? String(openIncidentsCount) : "—",
      sub: summary
        ? `${summary.suspected_leak_nodes} sensor(s) reporting anomaly`
        : "Evaluating network...",
      icon: Drop,
      accent: "var(--status-warning)",
      softBg: "var(--status-warning-soft)",
    },
    {
      label: "Critical Incidents",
      value: incidents ? String(incidents.critical_count) : "—",
      sub: "Ranked by Srujan equity-impact model",
      icon: WarningOctagon,
      accent: "var(--status-critical)",
      softBg: "var(--status-critical-soft)",
    },
    {
      label: "Estimated Water Loss",
      value: waterLoss
        ? `${waterLoss.total_estimated_loss_lph.toLocaleString()} L/hr`
        : "—",
      sub: waterLoss
        ? `${waterLoss.projected_daily_loss_liters.toLocaleString()} L/day · Top: ${waterLoss.top_loss_ward}`
        : "Calculating volume loss...",
      icon: ShieldWarning,
      accent: "var(--accent-sky)",
      softBg: "var(--accent-blue-soft)",
    },
    {
      label: "Sync & Connectivity",
      value: isOnline ? "Online" : "Offline",
      sub:
        totalPendingEvents > 0
          ? `${totalPendingEvents} event(s) buffered for sync`
          : `SQLite ${bundle?.health.database.journal_mode?.toUpperCase() ?? "WAL"} synchronized`,
      icon: Pulse,
      accent: isOnline ? "var(--status-normal)" : "var(--status-warning)",
      softBg: isOnline ? "var(--status-normal-soft)" : "var(--status-warning-soft)",
    },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="overview-heading" className="text-sm font-semibold uppercase tracking-wider text-sky-300">
          1 · Network Overview
        </h2>
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          All telemetry served from FastAPI + SQLite cache
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="aqua-card flex flex-col justify-between gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  {card.label}
                </span>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: card.softBg, color: card.accent }}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div>
                <p className="text-2xl font-bold tracking-tight tabular-nums">{card.value}</p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  {card.sub}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
