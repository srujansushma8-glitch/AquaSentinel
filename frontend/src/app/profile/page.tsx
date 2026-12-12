"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Key,
  ShieldCheck,
  SignOut,
  UserCircle,
} from "@phosphor-icons/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OperationsPageLayout } from "@/components/layout/OperationsPageLayout";
import { useAuth } from "@/lib/auth-context";
import { formatUtcDateTime } from "@/lib/formatters";

function ProfileContent() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <OperationsPageLayout
      title="Operator Profile & Role Permissions"
      subtitle="Verify your authenticated identity, ward/crew scope, and server-enforced FastAPI RBAC permissions."
    >
      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-5 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF4FC] border border-[#B8D4EE] flex items-center justify-center text-[#1675D1]">
                <UserCircle className="w-8 h-8" weight="duotone" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#06264B]">{user.full_name}</h2>
                <p className="text-xs font-semibold text-[#1675D1]">{user.role_label}</p>
              </div>
            </div>

            <dl className="space-y-3 text-xs border-t border-[#EAF4FC] pt-4">
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Employee ID</dt>
                <dd className="font-mono font-semibold text-[#06264B]">{user.employee_id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Email</dt>
                <dd className="font-mono text-[#06264B]">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Ward Scope</dt>
                <dd className="font-mono font-semibold text-[#1675D1]">
                  {user.assigned_ward_id ?? "City-Wide (All Wards)"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Assigned Crew</dt>
                <dd className="font-mono text-[#06264B]">
                  {user.assigned_team_id ?? "N/A"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Default Route</dt>
                <dd className="font-mono text-[#06264B]">{user.default_route}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#627D98]">Last Login (UTC)</dt>
                <dd className="font-mono text-[#334E68]">
                  {user.last_login_at ? formatUtcDateTime(user.last_login_at) : "Current Session"}
                </dd>
              </div>
            </dl>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href={user.default_route}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                <span>Open Default Workspace</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 transition-colors"
              >
                <SignOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE7F4] p-6 space-y-4 shadow-[0_8px_24px_rgba(6,38,75,0.06)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1675D1]" weight="duotone" />
                <h2 className="text-sm font-semibold text-[#06264B]">
                  Server-Enforced RBAC Permissions
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle className="w-3.5 h-3.5" weight="fill" />
                Active Session
              </span>
            </div>

            <p className="text-xs text-[#334E68]">
              All permissions below are validated directly on FastAPI dependencies
              using your SQLite session token.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {user.permissions.map((perm) => (
                <div
                  key={perm}
                  className="rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] px-3.5 py-2.5 flex items-center gap-2 text-xs font-mono font-medium text-[#06264B]"
                >
                  <Key className="w-3.5 h-3.5 text-[#1675D1] shrink-0" />
                  <span>{perm}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </OperationsPageLayout>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard allowedRoles={["system_admin", "city_engineer", "ward_engineer", "field_crew"]}>
      <ProfileContent />
    </AuthGuard>
  );
}
