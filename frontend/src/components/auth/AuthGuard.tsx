"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, ShieldWarning } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { AquaSentinelLogo } from "@/components/ui/AquaSentinelLogo";
import type { RoleName } from "@/types/auth";

function AuthSkeletonFallback() {
  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B] p-6 space-y-6">
      <div className="h-16 rounded-2xl bg-white border border-[#DCE7F4] px-6 flex items-center gap-3">
        <AquaSentinelLogo variant="icon" size="sm" priority />
        <span className="h-3 w-40 rounded-full bg-[#EAF4FC] animate-pulse" />
      </div>
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 h-80 rounded-2xl bg-[#06264B] animate-pulse" />
        <div className="lg:col-span-9 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse"
              />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function AuthGuardInner({
  allowedRoles,
  children,
}: {
  allowedRoles?: RoleName[];
  children: React.ReactNode;
}) {
  const { user, loading, isAuthenticated, suppressNextRedirect } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      if (suppressNextRedirect) {
        router.replace("/login");
        return;
      }
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
    }
  }, [isAuthenticated, loading, pathname, router, suppressNextRedirect]);

  if (loading || !isAuthenticated) {
    return <AuthSkeletonFallback />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B] flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#DCE7F4] p-8 text-center space-y-6 shadow-[0_14px_36px_rgba(6,38,75,0.1)]">
          <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
            <ShieldWarning className="w-6 h-6 text-red-600" weight="duotone" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif-display text-2xl font-bold text-[#06264B]">
              Access Restricted (403)
            </h1>
            <p className="text-sm text-[#334E68]">
              Your signed-in role (
              <span className="text-[#1675D1] font-semibold">
                {user.role_label}
              </span>
              ) does not have permission to open{" "}
              <code className="font-mono text-[#06264B] bg-[#EAF4FC] px-1.5 py-0.5 rounded">
                {pathname}
              </code>
              .
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href={user.default_route}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>Go to my workspace</span>
            </Link>
            <Link
              href="/"
              className="rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-4 py-2.5 text-sm font-medium text-[#06264B] hover:bg-[#DCEBFA] transition-colors"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function AuthGuard({
  allowedRoles,
  children,
}: {
  allowedRoles?: RoleName[];
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AuthSkeletonFallback />}>
      <AuthGuardInner allowedRoles={allowedRoles}>
        {children}
      </AuthGuardInner>
    </Suspense>
  );
}
