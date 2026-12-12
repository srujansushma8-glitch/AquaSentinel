"use client";

import dynamic from "next/dynamic";
import React from "react";

const PipelineMapClient = dynamic(() => import("./PipelineMapClient"), {
  ssr: false,
  loading: () => (
    <section className="aqua-card p-5">
      <div className="mb-3 h-5 w-64 animate-pulse rounded bg-slate-800" />
      <div className="h-[460px] animate-pulse rounded-xl bg-slate-900/70" />
    </section>
  ),
});

export function PipelineMap({
  onInspectIncident,
}: {
  onInspectIncident: (incidentId: string) => void;
}) {
  return <PipelineMapClient onInspectIncident={onInspectIncident} />;
}
