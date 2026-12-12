"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, ShieldWarning } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import type { RoleName } from "@/types/auth";

function AuthSkeletonFallback() {
  return (
    <div className="min-h-dvh bg-[#0B1220] text-white p-6 space-y-6">
      <div className="h-16 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 h-80 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
        <div className="lg:col-span-9 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse"
              />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 animate-pulse" />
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
      <div className="min-h-dvh bg-[#0B1220] text-white flex items-center justify-center px-6">
        <div className="max-w-md w-full rounded-2xl bg-[#13213A] border border-[#FF5A5F]/45 p-8 text-center space-y-6 shadow-[0_20px_48px_rgba(2,6,23,0.72)]">
          <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#FF5A5F]/45 flex items-center justify-center mx-auto">
            <ShieldWarning className="w-6 h-6 text-[#FF5A5F]" weight="duotone" />
          </div>
          <div className="space-y-2">
            <h1 className="heading-5 text-white">Access Restricted (403)</h1>
            <p className="body-6 text-slate-300">
              Your signed in role (
              <span className="text-[#00D4FF] font-semibold">
                {user.role_label}
              </span>
              ) does not have permission to open{" "}
              <code className="font-mono text-white">{pathname}</code>.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href={user.default_route}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-2 button-sm text-white motion-aqua-hover"
            >
              <Lock className="w-4 h-4" />
              <span>Go to my workspace</span>
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 px-4 py-2 button-sm text-slate-200 hover:text-white"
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
