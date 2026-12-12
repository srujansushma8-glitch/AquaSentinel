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
        <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F1A2E] border border-[#00D4FF]/35 flex items-center justify-center">
              <Scales className="w-5 h-5 text-[#00D4FF]" weight="duotone" />
            </div>
            <div>
              <p className="title-4 text-white">
                Scoring Formula · 100 x (0.35R + 0.35I + 0.20W + 0.10D)
              </p>
              <p className="caption-4 text-slate-400">
                Inspect side by side policy gains and ward level demand distributions
              </p>
            </div>
          </div>

          <Link
            href="/repairs"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-xsm text-white"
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
