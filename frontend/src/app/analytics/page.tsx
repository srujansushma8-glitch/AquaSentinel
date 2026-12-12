"use client";

import React from "react";
import { DownloadSimple } from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { OverviewCards } from "@/components/overview/OverviewCards";
import { useSync } from "@/lib/sync-manager";

function AnalyticsContent() {
  const { bundle, analyticsWindow } = useSync();

  const handleExportCsv = () => {
    const incidents = bundle?.incidents.incidents ?? [];
    const header = [
      "incident_id",
      "ward_name",
      "node_id",
      "title",
      "severity",
      "status",
      "leak_likelihood",
      "estimated_loss_lph",
      "affected_population",
      "priority_score",
    ].join(",");

    const rows = incidents.map((inc) =>
      [
        inc.id,
        `"${inc.ward_name.replaceAll('"', '""')}"`,
        inc.node_id,
        `"${inc.title.replaceAll('"', '""')}"`,
        inc.severity,
        inc.status,
        inc.leak_likelihood,
        inc.estimated_loss_lph,
        inc.affected_population,
        inc.priority_score ?? "",
      ].join(",")
    );

    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aquasentinel-simulated-report-${analyticsWindow}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      disclaimer: "DEMO / SIMULATED DATA — AquaSentinel Water Infrastructure Report",
      exported_at: new Date().toISOString(),
      window: analyticsWindow,
      water_loss_metrics: bundle?.analytics.water_loss_metrics ?? null,
      benchmarks: bundle?.analytics.benchmarks ?? [],
      incidents: bundle?.incidents.incidents ?? [],
      priorities: bundle?.priorities.priorities ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aquasentinel-simulated-report-${analyticsWindow}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <OperationsPageLayout
      title="Analytics & Simulated Operations Reports"
      subtitle="Evaluate flow and pressure time-series trends, ward severity distributions, water-loss estimates, and exportable benchmark reports."
    >
      <div className="rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-wrap items-center justify-between gap-3 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
        <div>
          <p className="text-sm font-semibold text-[#06264B]">
            Export Simulated Infrastructure Report ({analyticsWindow})
          </p>
          <p className="text-xs text-[#627D98]">
            Downloads scoped incidents, equity priority rankings, and water-loss metrics (DEMO / SIMULATED).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF4FC] hover:bg-[#DCEBFA] border border-[#B8D4EE] px-3.5 py-2 text-xs font-semibold text-[#06264B] transition-colors"
          >
            <DownloadSimple className="w-4 h-4 text-[#1675D1]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
          >
            <DownloadSimple className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      <OverviewCards />
      <AnalyticsCharts />
    </OperationsPageLayout>
  );
}

export default function AnalyticsPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer"]}>
      <AnalyticsContent />
    </AuthGuard>
  );
}
