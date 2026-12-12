"use client";

import React, { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { RecommendationsPanel } from "@/components/recommendations/RecommendationsPanel";
import { IncidentTable } from "@/components/incidents/IncidentTable";
import { IncidentDetailModal } from "@/components/incidents/IncidentDetailModal";

export default function RepairsPage() {
  const [inspectedIncidentId, setInspectedIncidentId] = useState<string | null>(null);

  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <OperationsPageLayout
        title="Smart Repair Recommendations & Crew Advisories"
        subtitle="Priority-ordered valve isolation, bypass planning, and skill-matched field crew advisories for suspected leaks."
      >
        <RecommendationsPanel />
        <IncidentTable onInspectIncident={(id) => setInspectedIncidentId(id)} />
        <IncidentDetailModal
          incidentId={inspectedIncidentId}
          onClose={() => setInspectedIncidentId(null)}
        />
      </OperationsPageLayout>
    </AuthGuard>
  );
}
