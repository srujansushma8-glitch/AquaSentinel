"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { PriorityAnalysisPanel } from "@/components/priorities/PriorityAnalysisPanel";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { EquityComparisonSection } from "@/components/EquityComparisonSection";

export default function ImpactPage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer"]}>
      <OperationsPageLayout
        title="Equity & Human Impact Prioritization"
        subtitle="Comparing human-impact weighted prioritization against FIFO and Largest-Leak-First dispatch strategies."
      >
        <PriorityAnalysisPanel />
        <AnalyticsCharts />
        <div className="rounded-3xl overflow-hidden border border-[#1E90FF]/25">
          <EquityComparisonSection />
        </div>
      </OperationsPageLayout>
    </AuthGuard>
  );
}
