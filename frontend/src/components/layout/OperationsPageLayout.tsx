"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  HardHat,
  MapPin,
  Pulse,
  Scales,
  SquaresFour,
  Wrench,
  X,
} from "@phosphor-icons/react";
import { SystemStatusBar } from "@/components/layout/SystemStatusBar";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import type { RoleName } from "@/types/auth";

const OPS_ROUTES: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; weight?: "regular" | "duotone" | "fill" }>;
  roles?: RoleName[];
}[] = [
  { href: "/dashboard", label: "Command Dashboard", icon: SquaresFour },
  { href: "/live-map", label: "Live Leak Map", icon: MapPin },
  {
    href: "/impact",
    label: "Equity Impact",
    icon: Scales,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { href: "/repairs", label: "Repair Queue", icon: Wrench },
  {
    href: "/sensors",
    label: "Sensors & Sync",
    icon: Pulse,
    roles: ["system_admin", "city_engineer", "ward_engineer"],
  },
  { href: "/field", label: "Field Crew Console", icon: HardHat },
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

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Operations routes drawer"
        >
          <div
            className="fixed inset-0 bg-[#0B1220]/90 backdrop-blur-lg"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-[#0F1A2E] border-r border-[#1E90FF]/35 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
                Operations Routes
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-2">
              {visibleRoutes.map((r) => {
                const Icon = r.icon;
                const active = pathname === r.href;
                return (
                  <Link
                    key={r.href}
                    href={r.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl title-4 border ${
                      active
                        ? "bg-[#172845] border-[#00D4FF] text-[#00D4FF]"
                        : "border-transparent text-slate-300 hover:bg-[#13213A]"
                    }`}
                  >
                    <Icon className="w-4 h-4" weight="duotone" />
                    <span>{r.label}</span>
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/"
              className="mt-auto inline-flex items-center gap-2 caption-2 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Landing Page</span>
            </Link>
          </aside>
        </div>
      )}

      {/* Route Switcher Strip */}
      <div className="border-b border-[#1E90FF]/20 bg-[#0F1A2E]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {visibleRoutes.map((r) => {
              const Icon = r.icon;
              const active = pathname === r.href;
              return (
                <Link
                  key={r.href}
                  href={r.href}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl caption-3 border motion-aqua-hover ${
                    active
                      ? "bg-[#172845] border-[#00D4FF] text-[#00D4FF]"
                      : "bg-[#13213A] border-[#1E90FF]/20 text-slate-300 hover:text-white hover:border-[#1E90FF]/50"
                  }`}
                >
                  <Icon className="w-4 h-4" weight="duotone" />
                  <span>{r.label}</span>
                </Link>
              );
            })}
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 caption-2 text-slate-300 hover:text-[#00D4FF]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Landing Page</span>
          </Link>
        </div>
      </div>

      <main
        id="main-content"
        className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6"
      >
        <div className="space-y-1">
          <span className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
            AquaSentinel Operations · Demo data / Simulated ward
          </span>
          <h1 className="heading-4 text-white">{title}</h1>
          <p className="body-6 text-slate-300">{subtitle}</p>
        </div>

        {errorMessage && !bundle && (
          <div
            role="alert"
            className="rounded-2xl bg-[#2B1622] border border-[#FF5A5F]/45 p-4 caption-2 text-rose-200"
          >
            Backend connection notice: {errorMessage}. Cached snapshots remain
            available during offline operation.
          </div>
        )}

        {loading && !bundle ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse"
                />
              ))}
            </div>
            <div className="h-96 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
