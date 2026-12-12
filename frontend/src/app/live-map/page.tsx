"use client";

import React, { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { PipelineMap } from "@/components/map/PipelineMap";
import { IncidentDetailModal } from "@/components/incidents/IncidentDetailModal";
import { OverviewCards } from "@/components/overview/OverviewCards";

export default function LiveMapPage() {
  const [inspectedIncidentId, setInspectedIncidentId] = useState<string | null>(null);

  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <OperationsPageLayout
        title="Live Pipeline & Ward Detection Map"
        subtitle="Interactive Google Maps, Dark Leaflet, and Offline Vector visualization of virtual water nodes, pipes, and suspected leaks."
      >
        <OverviewCards />
        <PipelineMap onInspectIncident={(id) => setInspectedIncidentId(id)} />
        <IncidentDetailModal
          incidentId={inspectedIncidentId}
          onClose={() => setInspectedIncidentId(null)}
        />
      </OperationsPageLayout>
    </AuthGuard>
  );
}
