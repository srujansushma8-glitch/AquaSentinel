"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowsClockwise,
  CloudSlash,
  Database,
  Drop,
  List,
  ShieldCheck,
  SignOut,
  WifiHigh,
  WifiSlash,
} from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { useSync } from "@/lib/sync-manager";
import { formatShortTime } from "@/lib/formatters";

interface SystemStatusBarProps {
  onOpenMobileMenu: () => void;
}

export function SystemStatusBar({ onOpenMobileMenu }: SystemStatusBarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const {
    bundle,
    connectivityState,
    isUsingCachedData,
    lastSyncAt,
    totalPendingEvents,
    syncing,
    syncNow,
    toggleSimulatedOffline,
  } = useSync();

  const isOnline = connectivityState === "online";
  const dataSource = bundle?.health.data_source ?? "connecting";

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E90FF]/20 bg-[#0F1A2E] px-4 py-3 sm:px-6">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E90FF]/30 bg-[#13213A] text-white lg:hidden"
            aria-label="Open navigation menu"
          >
            <List className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E90FF]/40 bg-[#13213A] text-[#00D4FF]">
              <Drop className="h-5 w-5" weight="fill" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="title-2 text-white">AquaSentinel</h1>
                <span className="hidden rounded-full border border-[#1E90FF]/30 bg-[#13213A] px-3 py-0.5 caption-5 font-mono text-[#00D4FF] sm:inline-flex">
                  {dataSource === "mock_adapter"
                    ? "Simulated Adapter"
                    : dataSource}
                </span>
              </div>
              <p className="caption-5 text-slate-400">
                Municipal Water Infrastructure Intelligence
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 caption-4"
            style={{
              backgroundColor: isOnline ? "#112A27" : "#2D2212",
              borderColor: isOnline ? "#22C55E" : "#F5A524",
              color: isOnline ? "#22C55E" : "#F5A524",
            }}
          >
            {isOnline ? (
              <WifiHigh className="h-4 w-4" weight="bold" />
            ) : (
              <WifiSlash className="h-4 w-4" weight="bold" />
            )}
            <span>
              {connectivityState === "online"
                ? "Online"
                : connectivityState === "simulated_offline"
                  ? "Simulated Offline"
                  : connectivityState === "browser_offline"
                    ? "Browser Offline"
                    : "Backend Offline"}
            </span>
          </div>

          <div
            className="inline-flex items-center gap-2 rounded-full border border-[#1E90FF]/25 bg-[#13213A] px-3 py-1 caption-4 font-mono tabular-nums text-slate-200"
            title="Queued events awaiting synchronization"
          >
            <Database className="h-4 w-4 text-[#00D4FF]" />
            <span>Pending: {totalPendingEvents}</span>
          </div>

          <span className="hidden caption-5 text-slate-400 tabular-nums md:inline">
            Last sync: {formatShortTime(lastSyncAt)}
            {isUsingCachedData ? " (Cached)" : ""}
          </span>

          <button
            type="button"
            onClick={() => void toggleSimulatedOffline()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#1E90FF]/35 bg-[#13213A] hover:bg-[#172845] px-3 py-2 button-xsm text-white motion-aqua-hover"
          >
            <CloudSlash className="h-4 w-4 text-[#F5A524]" />
            <span>
              {connectivityState === "simulated_offline"
                ? "Restore Online"
                : "Simulate Offline"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-3 py-2 button-xsm text-white motion-aqua-hover disabled:opacity-60"
          >
            <ArrowsClockwise
              className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
              weight="bold"
            />
            <span>{syncing ? "Syncing" : "Sync Now"}</span>
          </button>

          {user && (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-[#1E90FF]/35 bg-[#13213A] px-3 py-1 caption-4 xl:inline-flex">
                <ShieldCheck className="h-4 w-4 text-[#00D4FF]" weight="duotone" />
                <span className="font-semibold text-white">{user.full_name}</span>
                <span className="text-sky-300">{user.role_label}</span>
                {(user.assigned_ward_id || user.assigned_team_id) && (
                  <span className="rounded-lg bg-[#0F1A2E] border border-[#1E90FF]/30 px-2 py-0.5 font-mono caption-5 text-[#00D4FF]">
                    {user.assigned_ward_id ?? user.assigned_team_id}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#FF5A5F]/45 bg-[#2B1622] hover:bg-[#381C2C] px-3 py-2 button-xsm text-rose-200 motion-aqua-hover"
                title={`Sign out (${user.employee_id})`}
              >
                <SignOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
