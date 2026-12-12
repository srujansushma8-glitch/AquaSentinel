"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  LayoutDashboard,
  Map as MapIcon,
  Scale,
  Wrench,
  X,
} from "lucide-react";
import { SystemStatusBar } from "@/components/layout/SystemStatusBar";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import type { RoleName } from "@/types/auth";

const OPS_ROUTES: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: RoleName[];
}[] = [
  { href: "/dashboard", label: "Command Dashboard", icon: LayoutDashboard },
  { href: "/live-map", label: "Live Map", icon: MapIcon },
  {
    href: "/impact",
    label: "Equity Impact",
    icon: Scale,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { href: "/repairs", label: "Repair Advisories", icon: Wrench },
  {
    href: "/sensors",
    label: "Sensors & Sync",
    icon: Activity,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
];

export function OperationsPageLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useAuth();
  const { loading, bundle, errorMessage } = useSync();
  const visibleRoutes = OPS_ROUTES.filter(
    (r) => !r.roles || !user || r.roles.includes(user.role)
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[#0B1220] text-white">
      <SystemStatusBar onOpenMobileMenu={() => setDrawerOpen(true)} />

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-slate-950/80" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 bg-[#0F1D34] border-r border-[#1E90FF]/35 p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-[#00D4FF]">
                Operations Routes
              </span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <X className="w-5 h-5 text-slate-300" />
              </button>
            </div>
            <nav className="flex flex-col gap-1.5">
              {visibleRoutes.map((r) => {
                const Icon = r.icon;
                const active = pathname === r.href;
                return (
                  <Link
                    key={r.href}
                    href={r.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium border ${
                      active
                        ? "bg-[#1E90FF]/20 border-[#00D4FF]/45 text-[#00D4FF]"
                        : "border-transparent text-slate-300 hover:bg-[#0B2A4A]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{r.label}</span>
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/"
              className="mt-auto inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Landing Page
            </Link>
          </aside>
        </div>
      )}

      {/* Top Route Switcher Bar */}
      <div className="border-b border-[#1E90FF]/20 bg-[#0E192D]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {visibleRoutes.map((r) => {
              const Icon = r.icon;
              const active = pathname === r.href;
              return (
                <Link
                  key={r.href}
                  href={r.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-[#1E90FF]/20 border-[#00D4FF]/50 text-[#00D4FF]"
                      : "bg-[#0B1220]/70 border-sky-400/15 text-slate-300 hover:text-white hover:border-[#1E90FF]/40"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{r.label}</span>
                </Link>
              );
            })}
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#00D4FF]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Landing Page</span>
          </Link>
        </div>
      </div>

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#00D4FF]">
              AquaSentinel Operations • Demo data / Simulated ward
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
              {title}
            </h1>
            <p className="text-sm text-slate-300 mt-1">{subtitle}</p>
          </div>
        </div>

        {errorMessage && !bundle && (
          <div className="rounded-2xl bg-[#FF5A5F]/15 border border-[#FF5A5F]/40 p-4 text-sm text-rose-200">
            Backend connection notice: {errorMessage}. Cached or simulated fallback views remain available when online.
          </div>
        )}

        {loading && !bundle ? (
          <div className="space-y-4">
            <div className="aqua-card h-36 animate-pulse" />
            <div className="aqua-card h-96 animate-pulse" />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
