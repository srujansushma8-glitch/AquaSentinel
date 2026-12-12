"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useSync } from "@/lib/sync-manager";

export function OperationsPageLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { loading, bundle } = useSync();

  return (
    <DashboardShell>
      <div className="rounded-2xl bg-[#06264B] text-white border border-[#031A35] p-5 sm:p-6 shadow-[0_12px_32px_rgba(6,38,75,0.14)] flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#56B8F5]">
            AquaSentinel Operations · DEMO / SIMULATED
          </span>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200">{subtitle}</p>
        </div>
      </div>

      {loading && !bundle ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse"
              />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
        </div>
      ) : (
        children
      )}
    </DashboardShell>
  );
}
