"use client";

import React, { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { OverviewCards } from "@/components/overview/OverviewCards";
import { IncidentTable } from "@/components/incidents/IncidentTable";
import { IncidentDetailModal } from "@/components/incidents/IncidentDetailModal";
import { LiveMonitoringPanel } from "@/components/monitoring/LiveMonitoringPanel";

export default function LeakDetectionPage() {
  const [inspectedIncidentId, setInspectedIncidentId] = useState<string | null>(null);

  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <OperationsPageLayout
        title="Intelligent Leak Detection & Incident Triage"
        subtitle="Inspect active suspected underground leaks, residual pressure anomalies, confidence scores, and ward-scoped incident histories."
      >
        <OverviewCards />
        <IncidentTable onInspectIncident={(id) => setInspectedIncidentId(id)} />
        <LiveMonitoringPanel />
        <IncidentDetailModal
          incidentId={inspectedIncidentId}
          onClose={() => setInspectedIncidentId(null)}
        />
      </OperationsPageLayout>
    </AuthGuard>
  );
}
