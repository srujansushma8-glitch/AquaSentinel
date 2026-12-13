"use client";

import React from "react";
import {
  ClockCountdown,
  Drop,
  Pulse,
  WarningOctagon,
} from "@phosphor-icons/react";
import { useSync } from "@/lib/sync-manager";

export function OverviewCards() {
  const { bundle } = useSync();

  const summary = bundle?.sensors.summary;
  const incidents = bundle?.incidents;
  const waterLoss = bundle?.analytics.water_loss_metrics;
  const recs = bundle?.recommendations.recommendations ?? [];

  const openIncidentsCount = incidents
    ? incidents.incidents.filter((inc) => inc.status !== "resolved").length
    : 0;

  const avgEtaMinutes =
    recs.length > 0
      ? Math.round(
          recs.reduce((acc, item) => acc + item.estimated_eta_min, 0) / recs.length
        )
      : null;

  const sensorHealthPct =
    summary && summary.total_nodes > 0
      ? Math.round((summary.online_nodes / summary.total_nodes) * 1000) / 10
      : null;

  const cards = [
    {
      label: "Estimated Water Loss",
      value: waterLoss
        ? `${waterLoss.total_estimated_loss_lph.toLocaleString()} L/hr`
        : "—",
      sub: waterLoss
        ? `${waterLoss.projected_daily_loss_liters.toLocaleString()} L/day · Top: ${waterLoss.top_loss_ward} (DEMO)`
        : "Calculating volume loss...",
      icon: Drop,
      accent: "#1675D1",
      softBg: "#EAF4FC",
    },
    {
      label: "Active Suspected Leaks",
      value: incidents ? String(openIncidentsCount) : "—",
      sub: summary
        ? `${incidents?.critical_count ?? 0} critical · ${summary.suspected_leak_nodes} abnormal node(s)`
        : "Evaluating network...",
      icon: WarningOctagon,
      accent: "#DC2626",
      softBg: "#FEF2F2",
    },
    {
      label: "Average Response Time",
      value: avgEtaMinutes !== null ? `${avgEtaMinutes} min` : "—",
      sub:
        recs.length > 0
          ? recs.some((item) => item.data_source === "srujan_engine")
            ? `Mean crew ETA across ${recs.length} route(s) · Estimated (demo)`
            : `Mean crew advisory ETA across ${recs.length} route(s) (DEMO)`
          : "No active dispatch ETAs",
      icon: ClockCountdown,
      accent: "#B45309",
      softBg: "#FFFBEB",
    },
    {
      label: "Sensor Health",
      value: sensorHealthPct !== null ? `${sensorHealthPct.toFixed(1)}%` : "—",
      sub: summary
        ? `${summary.online_nodes}/${summary.total_nodes} online · ${summary.degraded_nodes} degraded · ${summary.offline_nodes} offline`
        : "Loading sensor telemetry...",
      icon: Pulse,
      accent: "#15803D",
      softBg: "#ECFDF3",
    },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="overview-heading"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1675D1]"
        >
          Operations Overview · DEMO / SIMULATED
        </h2>
        <span className="text-xs text-[#627D98]">
          Live telemetry from FastAPI + SQLite cache
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-2xl bg-white border border-[#DCE7F4] flex flex-col justify-between gap-3 p-5 shadow-[0_8px_24px_rgba(6,38,75,0.06)]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#334E68]">
                  {card.label}
                </span>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: card.softBg, color: card.accent }}
                >
                  <Icon className="h-5 w-5" weight="duotone" />
                </span>
              </div>

              <div>
                <p className="text-2xl font-bold tracking-tight tabular-nums text-[#06264B]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#627D98]">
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
