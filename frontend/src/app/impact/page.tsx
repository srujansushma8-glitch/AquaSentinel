"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Scales } from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { PriorityAnalysisPanel } from "@/components/priorities/PriorityAnalysisPanel";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";

export default function ImpactPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer"]}>
      <OperationsPageLayout
        title="Equity & Human Impact Prioritization"
        subtitle="Audit priority scores weighted by hospital proximity, school access, household population, water loss severity, and duration against FIFO benchmarks."
      >
        <div className="rounded-2xl bg-white border border-[#DCE7F4] p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF4FC] border border-[#B8D4EE] flex items-center justify-center">
              <Scales className="w-5 h-5 text-[#1675D1]" weight="duotone" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#06264B]">
                Scoring Formula · 100 × (0.35R + 0.35I + 0.20W + 0.10D)
              </p>
              <p className="text-xs text-[#627D98]">
                Inspect side-by-side policy gains and ward-level demand distributions (DEMO / SIMULATED)
              </p>
            </div>
          </div>

          <Link
            href="/repairs"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <span>Open Repair Priority Queue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <PriorityAnalysisPanel />
        <AnalyticsCharts />
      </OperationsPageLayout>
    </AuthGuard>
  );
}
