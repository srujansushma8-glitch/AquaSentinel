"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowsClockwise,
  Bell,
  CloudSlash,
  Database,
  Drop,
  GearSix,
  List,
  MagnifyingGlass,
  ShieldCheck,
  SignOut,
  UserCircle,
  Warning,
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

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !bundle) return [];

    const matches: Array<{
      id: string;
      kind: "Incident" | "Sensor" | "Ward";
      title: string;
      subtitle: string;
      href: string;
    }> = [];

    for (const inc of bundle.incidents.incidents) {
      if (
        inc.title.toLowerCase().includes(q) ||
        inc.ward_name.toLowerCase().includes(q) ||
        inc.node_id.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `inc-${inc.id}`,
          kind: "Incident",
          title: inc.title,
          subtitle: `${inc.ward_name} · ${inc.severity.toUpperCase()}`,
          href: `/incidents/${encodeURIComponent(inc.id)}`,
        });
      }
    }

    for (const node of bundle.sensors.nodes) {
      if (
        node.name.toLowerCase().includes(q) ||
        node.id.toLowerCase().includes(q) ||
        node.ward_name.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `node-${node.id}`,
          kind: "Sensor",
          title: `${node.id} · ${node.name}`,
          subtitle: `${node.ward_name} · ${node.sensor_status}`,
          href: "/sensors",
        });
      }
    }

    for (const ward of bundle.wards.wards) {
      if (ward.name.toLowerCase().includes(q) || ward.code.toLowerCase().includes(q)) {
        matches.push({
          id: `ward-${ward.id}`,
          kind: "Ward",
          title: `${ward.code} · ${ward.name}`,
          subtitle: `Pop: ${ward.population.toLocaleString()} (Simulated)`,
          href: "/live-map",
        });
      }
    }

    return matches.slice(0, 6);
  }, [bundle, searchQuery]);

  const activeAlerts = useMemo(() => {
    const incs = bundle?.incidents.incidents ?? [];
    return incs.filter((i) => i.status !== "resolved").slice(0, 5);
  }, [bundle]);

  const isOnline = connectivityState === "online";
  const badgeCount = activeAlerts.length + (totalPendingEvents > 0 ? 1 : 0);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE7F4] bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6 shadow-[0_2px_12px_rgba(6,38,75,0.04)]">
      <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-3">
        {/* Left: Mobile Drawer Button + Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7F4] bg-[#EAF4FC] text-[#06264B] hover:bg-[#D9ECFB] lg:hidden"
            aria-label="Open sidebar navigation"
          >
            <List className="h-5 w-5" />
          </button>

          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#06264B] text-[#56B8F5] shadow-sm">
              <Drop className="h-5 w-5" weight="fill" />
            </span>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-[#06264B] tracking-tight">
                  Aqua<span className="text-[#1675D1]">Sentinel</span>
                </span>
                <span className="rounded-full border border-[#B8D4EE] bg-[#EAF4FC] px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#1675D1]">
                  DEMO / SIMULATED
                </span>
              </div>
              <p className="text-[11px] text-[#627D98]">
                Water Infrastructure Intelligence Console
              </p>
            </div>
          </Link>
        </div>

        {/* Center: Global Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
          <div className="relative">
            <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#627D98]" />
            <input
              id="global-dashboard-search"
              name="globalSearch"
              type="search"
              value={searchQuery}
              onFocus={() => {
                setSearchOpen(true);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              placeholder="Search leaks, nodes, wards..."
              aria-label="Search leaks, pipeline nodes, or wards"
              className="w-full rounded-xl border border-[#DCE7F4] bg-[#F4F7FA] py-2 pl-9 pr-3 text-xs text-[#06264B] placeholder:text-[#627D98] focus:border-[#1675D1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1675D1]/20"
            />
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-2 rounded-xl border border-[#DCE7F4] bg-white shadow-[0_14px_36px_rgba(6,38,75,0.12)] overflow-hidden z-50">
              {searchResults.length === 0 ? (
                <p className="p-3 text-xs text-[#627D98]">
                  No matching incidents, nodes, or wards found.
                </p>
              ) : (
                <ul className="divide-y divide-[#EAF4FC]">
                  {searchResults.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#EAF4FC] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#06264B]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#627D98]">
                            {item.subtitle}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md bg-[#EAF4FC] border border-[#B8D4EE] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#1675D1]">
                          {item.kind}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: System Status, Sync Controls, Notifications, Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Online / Offline Status Pill */}
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isOnline
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
            title={
              lastSyncAt
                ? `Last sync: ${formatShortTime(lastSyncAt)}${isUsingCachedData ? " (Cached)" : ""}`
                : "System connectivity status"
            }
          >
            {isOnline ? (
              <WifiHigh className="h-3.5 w-3.5" weight="bold" />
            ) : (
              <WifiSlash className="h-3.5 w-3.5" weight="bold" />
            )}
            <span>
              {connectivityState === "online"
                ? "Online"
                : connectivityState === "simulated_offline"
                  ? "Sim Offline"
                  : connectivityState === "browser_offline"
                    ? "Offline"
                    : "API Offline"}
            </span>
          </div>

          {/* Pending Sync Pill */}
          <div
            className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#DCE7F4] bg-[#F4F7FA] px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#06264B]"
            title="Queued events awaiting synchronization"
          >
            <Database className="h-3.5 w-3.5 text-[#1675D1]" />
            <span>Queue: {totalPendingEvents}</span>
          </div>

          {/* Simulate Offline Toggle */}
          <button
            type="button"
            onClick={() => void toggleSimulatedOffline()}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#DCE7F4] bg-[#F4F7FA] hover:bg-[#EAF4FC] px-2.5 py-1.5 text-xs font-medium text-[#06264B] transition-colors"
          >
            <CloudSlash className="h-3.5 w-3.5 text-amber-600" />
            <span>{connectivityState === "simulated_offline" ? "Go Online" : "Sim Offline"}</span>
          </button>

          {/* Sync Now Button */}
          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors disabled:opacity-60"
          >
            <ArrowsClockwise
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              weight="bold"
            />
            <span className="hidden sm:inline">{syncing ? "Syncing" : "Sync"}</span>
          </button>

          {/* Notification Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setSearchOpen(false);
                setProfileOpen(false);
              }}
              aria-expanded={notifOpen}
              aria-label="Open notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE7F4] bg-[#F4F7FA] hover:bg-[#EAF4FC] text-[#06264B]"
            >
              <Bell className="h-4 w-4" weight="duotone" />
              {badgeCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#DCE7F4] bg-white shadow-[0_14px_36px_rgba(6,38,75,0.14)] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#EAF4FC] bg-[#06264B] text-white flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Alerts &amp; System Notices
                  </span>
                  <span className="text-[10px] font-mono text-[#56B8F5]">
                    DEMO / SIMULATED
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#EAF4FC]">
                  {totalPendingEvents > 0 && (
                    <Link
                      href="/settings"
                      onClick={() => setNotifOpen(false)}
                      className="block px-4 py-3 hover:bg-[#EAF4FC]"
                    >
                      <p className="text-xs font-semibold text-amber-700">
                        {totalPendingEvents} Offline Event(s) Queued
                      </p>
                      <p className="text-[11px] text-[#627D98] mt-0.5">
                        Buffered in IndexedDB / SQLite outbox.
                      </p>
                    </Link>
                  )}

                  {activeAlerts.length === 0 ? (
                    <p className="px-4 py-4 text-xs text-[#627D98]">
                      No active suspected leak alerts right now.
                    </p>
                  ) : (
                    activeAlerts.map((inc) => (
                      <Link
                        key={inc.id}
                        href={`/incidents/${encodeURIComponent(inc.id)}`}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-2.5 px-4 py-3 hover:bg-[#EAF4FC]"
                      >
                        <Warning
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{
                            color: inc.severity === "critical" ? "#DC2626" : "#D97706",
                          }}
                          weight="fill"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#06264B]">
                            {inc.title}
                          </p>
                          <p className="text-[11px] text-[#627D98]">
                            {inc.ward_name} · {inc.estimated_loss_lph.toLocaleString()} L/hr
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 border-t border-[#DCE7F4] bg-[#F4F7FA] flex justify-between text-[11px] font-medium">
                  <Link
                    href="/leak-detection"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#1675D1] hover:underline"
                  >
                    View all leaks
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#334E68] hover:text-[#06264B]"
                  >
                    Sync diagnostics
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          {user && (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setSearchOpen(false);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="Open user profile menu"
                className="inline-flex items-center gap-2 rounded-lg border border-[#DCE7F4] bg-[#EAF4FC] hover:bg-[#DCEBFA] px-2.5 py-1.5 text-xs font-medium text-[#06264B]"
              >
                <ShieldCheck className="h-4 w-4 text-[#1675D1]" weight="duotone" />
                <span className="hidden lg:inline max-w-[140px] truncate">
                  {user.role_label}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#DCE7F4] bg-white shadow-[0_14px_36px_rgba(6,38,75,0.14)] overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#EAF4FC] bg-[#06264B] text-white space-y-0.5">
                    <p className="text-xs font-semibold">{user.full_name}</p>
                    <p className="text-[11px] text-[#56B8F5]">{user.role_label}</p>
                    <p className="text-[11px] font-mono text-slate-300">
                      {user.employee_id} · {user.assigned_ward_id ?? user.assigned_team_id ?? "City-Wide"}
                    </p>
                  </div>

                  <div className="p-1.5 space-y-1">
                    <Link
                      href="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#06264B] hover:bg-[#EAF4FC]"
                    >
                      <UserCircle className="w-4 h-4 text-[#1675D1]" />
                      <span>User Profile</span>
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#06264B] hover:bg-[#EAF4FC]"
                    >
                      <GearSix className="w-4 h-4 text-[#1675D1]" />
                      <span>Settings &amp; Sync</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <SignOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
