"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { RoleName } from "@/types/auth";

export function AuthGuard({
  allowedRoles,
  children,
}: {
  allowedRoles?: RoleName[];
  children: React.ReactNode;
}) {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
    }
  }, [isAuthenticated, loading, pathname, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-white flex flex-col items-center justify-center gap-3 px-6">
        <div className="w-10 h-10 rounded-full border-2 border-[#1E90FF]/30 border-t-[#00D4FF] animate-spin" />
        <p className="text-sm font-mono text-slate-300">
          Verifying AquaSentinel session...
        </p>
      </div>
    );
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-white flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-3xl bg-[#0F1D34] border border-[#FF5A5F]/40 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#FF5A5F]/15 border border-[#FF5A5F]/40 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-[#FF5A5F]" />
          </div>
          <h1 className="text-xl font-bold text-white">Access Restricted (403)</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Your signed-in role (
            <span className="text-[#00D4FF] font-semibold">{user.role_label}</span>) does
            not have permission to open <code className="font-mono">{pathname}</code>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={user.default_route}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] text-white text-sm font-semibold"
            >
              <Lock className="w-4 h-4" />
              Go to My Workspace
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full border border-sky-400/30 text-slate-200 text-sm font-medium hover:border-[#00D4FF]"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
