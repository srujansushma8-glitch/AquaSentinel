"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Eye,
  EyeSlash,
  HardHat,
  Key,
  Lock,
  Shield,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "@phosphor-icons/react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { AQUA_EASE } from "@/components/ui/AquaMotion";
import { AquaSentinelLogo } from "@/components/ui/AquaSentinelLogo";
import type { DemoAccountInfo, RoleName } from "@/types/auth";

const ROLE_ICON: Record<
  RoleName,
  React.ComponentType<{ className?: string; weight?: "regular" | "duotone" | "fill" | "bold" }>
> = {
  system_admin: Shield,
  city_engineer: ShieldCheck,
  ward_engineer: HardHat,
  field_crew: Wrench,
};

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthenticated, login, demoLogin, clearLogoutRedirect } = useAuth();

  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<RoleName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [demoAccounts, setDemoAccounts] = useState<DemoAccountInfo[]>([]);
  const [demoNotice, setDemoNotice] = useState<string>("");
  const [demoAccountsLoading, setDemoAccountsLoading] = useState<boolean>(true);
  const [demoAccountsError, setDemoAccountsError] = useState<string | null>(null);

  useEffect(() => {
    clearLogoutRedirect();
  }, [clearLogoutRedirect]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target =
        nextPath && nextPath.startsWith("/") ? nextPath : user.default_route;
      router.replace(target);
    }
  }, [isAuthenticated, nextPath, router, user]);

  const loadDemoAccounts = useCallback(async () => {
    setDemoAccountsLoading(true);
    setDemoAccountsError(null);
    try {
      const res = await apiClient.getDemoAccounts();
      if (!res.demo_enabled) {
        setDemoAccounts([]);
        setDemoNotice(res.notice);
      } else {
        setDemoAccounts(res.accounts);
        setDemoNotice(res.notice);
      }
    } catch (err) {
      setDemoAccountsError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to reach the FastAPI authentication service."
      );
    } finally {
      setDemoAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadDemoAccounts();
      }
    });
    return () => {
      active = false;
    };
  }, [loadDemoAccounts]);

  const validateIdentifier = (val: string) => {
    const cleaned = val.trim();
    if (!cleaned) return "Enter your municipal email address or employee ID.";
    if (cleaned.includes("@")) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
      if (!emailOk) return "Enter a valid municipal email format.";
    } else if (cleaned.length < 4) {
      return "Employee ID must contain at least four characters.";
    }
    return null;
  };

  const formatAuthError = (err: unknown, fallback: string): string => {
    if (!(err instanceof ApiClientError)) return fallback;
    switch (err.code) {
      case "AUTH_FAILED":
        return err.message || "Invalid email/employee ID or password.";
      case "ACCOUNT_DISABLED":
        return err.message || "This account has been deactivated by a System Administrator.";
      case "UNAUTHENTICATED":
        return err.message || "Unauthorized access. Please sign in again.";
      case "DATABASE_ERROR":
        return err.message || "Database connection or query failure occurred.";
      case "REQUEST_TIMEOUT":
      case "GATEWAY_TIMEOUT":
        return err.message || "Authentication request timed out. Please retry.";
      case "BACKEND_UNAVAILABLE":
      case "OFFLINE_OR_UNREACHABLE":
        return (
          err.message ||
          "Unable to connect to the AquaSentinel backend service. Verify connectivity or try again shortly."
        );
      case "VALIDATION_ERROR":
        return "Check your email/employee ID and password format and try again.";
      default:
        return err.message || fallback;
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || demoLoadingRole !== null) return;
    setError(null);
    setNotice(null);

    const idErr = validateIdentifier(identifier);
    if (idErr) {
      setError(idErr);
      return;
    }
    if (!password.trim()) {
      setError("Enter your account password before signing in.");
      return;
    }

    setSubmitting(true);
    try {
      const defaultRoute = await login(identifier.trim(), password, rememberMe);
      const target =
        nextPath && nextPath.startsWith("/") ? nextPath : defaultRoute;
      router.push(target);
    } catch (err) {
      setError(
        formatAuthError(
          err,
          "Sign in failed. Verify your credentials and backend connection."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (role: RoleName) => {
    if (submitting || demoLoadingRole !== null) return;
    setError(null);
    setNotice(null);
    setDemoLoadingRole(role);
    try {
      const defaultRoute = await demoLogin(role);
      const target =
        nextPath && nextPath.startsWith("/") ? nextPath : defaultRoute;
      router.push(target);
    } catch (err) {
      setError(
        formatAuthError(
          err,
          "Simulated demo sign in failed. Verify connection to the FastAPI backend."
        )
      );
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const idErr = validateIdentifier(forgotIdentifier);
    if (idErr) {
      setError(idErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.forgotPassword(forgotIdentifier.trim());
      setNotice(res.message);
      if (res.simulated_reset_token) {
        setResetToken(res.simulated_reset_token);
        setMode("reset");
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to issue a reset token. Check the identifier and retry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.resetPassword(resetToken.trim(), newPassword);
      setNotice(res.message);
      setNewPassword("");
      setResetToken("");
      setMode("login");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Password reset failed. Verify the reset token and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B] flex flex-col justify-between">
      {/* Top Bar matching Landing Page Header */}
      <header className="sticky top-0 z-40 bg-[#031A35] text-white border-b border-white/10">
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="AquaSentinel Home"
            className="inline-flex items-center rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#56B8F5]"
          >
            <AquaSentinelLogo variant="full" surface="dark" size="md" priority />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#06264B] hover:bg-[#0B3363] border border-white/15 px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#56B8F5]" />
            <span>Back to Website</span>
          </Link>
        </div>
      </header>

      {/* Main Split Portal */}
      <main
        id="main-content"
        className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch"
      >
        {/* Left: Deep Navy Pipeline Visual & Role Evaluation Cards */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: AQUA_EASE }}
          className="lg:col-span-7 relative overflow-hidden rounded-2xl bg-[#06264B] text-white border border-[#0D396B] shadow-[0_18px_48px_rgba(3,26,53,0.2)] flex flex-col justify-between p-6 sm:p-8 lg:p-10"
        >
          {/* Subtle Underground Pipeline Background Image */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src="/images/underground-pipeline-trench.jpg"
              alt="Excavated municipal underground water distribution pipeline and valve"
              className="w-full h-full object-cover opacity-25"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(160deg, rgba(3,26,53,0.96) 0%, rgba(6,38,75,0.92) 55%, rgba(6,38,75,0.84) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#031A35] border border-[#56B8F5]/35 px-3.5 py-1.5 text-xs font-mono text-[#56B8F5]">
              <Lock className="w-3.5 h-3.5" />
              <span>Role-Scoped Operations Access · DEMO / SIMULATED</span>
            </div>

            <div className="space-y-3 max-w-xl">
              <h1 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-white">
                Predict. Prioritize.{" "}
                <span className="text-[#56B8F5]">Protect.</span>
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                Sign in to access AquaSentinel&apos;s simulated water network map,
                residual leak diagnostics, equity-weighted repair priorities, and
                offline-resilient field crew coordination.
              </p>
            </div>

            {/* Simulated Demo Evaluation Accounts */}
            <div className="rounded-2xl bg-[#031A35]/88 backdrop-blur-md border border-white/15 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <UserCheck className="w-4 h-4 text-[#56B8F5]" weight="duotone" />
                  <span>Simulated Demo Accounts (Quick Sign-In)</span>
                </div>
                <span className="text-[11px] font-mono rounded-full bg-[#06264B] border border-[#56B8F5]/35 px-2.5 py-0.5 text-[#56B8F5]">
                  4 RBAC Roles
                </span>
              </div>

              <p className="text-xs text-slate-300">
                {demoNotice ||
                  "Select any simulated role below to test FastAPI-enforced permissions and ward boundaries."}
              </p>

              {demoAccountsLoading ? (
                <div className="space-y-2.5 pt-1">
                  <div className="rounded-xl bg-[#06264B]/80 border border-white/10 p-3 flex items-center justify-between text-xs text-slate-300">
                    <span>Connecting to AquaSentinel backend API...</span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#56B8F5] animate-ping" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-20 rounded-xl bg-[#06264B]/80 border border-white/10 animate-pulse p-3"
                      />
                    ))}
                  </div>
                </div>
              ) : demoAccountsError ? (
                <div className="rounded-xl bg-red-950/70 border border-red-400/50 p-4 space-y-2">
                  <p className="text-xs text-red-100">
                    {demoAccountsError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadDemoAccounts()}
                    className="rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Retry Connection
                  </button>
                </div>
              ) : demoAccounts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {demoAccounts.map((acc) => {
                    const Icon = ROLE_ICON[acc.role] ?? Shield;
                    const busy = demoLoadingRole === acc.role;
                    return (
                      <button
                        key={acc.role}
                        type="button"
                        disabled={demoLoadingRole !== null || submitting}
                        onClick={() => void handleDemoSignIn(acc.role)}
                        className="text-left rounded-xl bg-[#06264B]/90 hover:bg-[#0D396B] active:scale-[0.98] border border-white/15 hover:border-[#56B8F5] p-3.5 space-y-1 transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#56B8F5]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                            <Icon className="w-4 h-4 text-[#56B8F5]" weight="duotone" />
                            <span>{acc.role_label}</span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-300">
                            {busy ? "Signing in..." : acc.employee_id}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 line-clamp-2">
                          {acc.scope_summary}
                        </p>
                        <p className="text-[11px] font-mono text-[#56B8F5]">
                          {acc.email} · {acc.default_route}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-[#06264B] border border-white/10 p-4 text-xs text-slate-300">
                  Simulated demo accounts are disabled. Use your provisioned credentials.
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>PBKDF2-HMAC-SHA256 Password Hashing</span>
            <span>SQLite WAL Session Ledger</span>
          </div>
        </motion.section>

        {/* Right: Clean White Sign-In Card */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06, ease: AQUA_EASE }}
          className="lg:col-span-5 flex items-center"
        >
          <div className="w-full rounded-2xl bg-white border border-[#DCE7F4] p-6 sm:p-8 shadow-[0_14px_36px_rgba(6,38,75,0.08)] space-y-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1675D1]">
                  Operations Portal
                </span>
                <span className="h-[1px] w-10 bg-[#B8D4EE]" aria-hidden="true" />
              </div>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#06264B]">
                {mode === "login"
                  ? "Operator Sign In"
                  : mode === "forgot"
                    ? "Reset Password"
                    : "Set New Password"}
              </h2>
              <p className="text-xs sm:text-sm text-[#627D98]">
                {mode === "login"
                  ? "Enter your municipal Email or Employee ID and password."
                  : mode === "forgot"
                    ? "Submit your Email or Employee ID to generate a single-use reset token."
                    : "Enter the single-use token and choose a new password (min 8 chars)."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" weight="fill" />
                <span>{notice}</span>
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-identifier"
                    className="block text-xs font-semibold text-[#06264B]"
                  >
                    Email or Employee ID
                  </label>
                  <input
                    id="login-identifier"
                    name="identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@aquasentinel.demo or AS-ADM-001"
                    className="w-full rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] focus:border-[#1675D1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1675D1]/20 px-4 py-3 text-sm text-[#06264B] placeholder:text-[#627D98]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#06264B]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] focus:border-[#1675D1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1675D1]/20 px-4 py-3 pr-11 text-sm text-[#06264B] placeholder:text-[#627D98]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#627D98] hover:text-[#1675D1] rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1675D1]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeSlash className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="inline-flex items-center gap-2 text-[#334E68] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#B8D4EE] text-[#1675D1] focus:ring-[#1675D1]"
                    />
                    <span>Remember me (14 days)</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setNotice(null);
                      setMode("forgot");
                    }}
                    className="font-medium text-[#1675D1] hover:text-[#06264B] transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoadingRole !== null}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1675D1] hover:bg-[#1362B0] active:scale-[0.98] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(22,117,209,0.28)] transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1675D1]"
                >
                  <span>{submitting ? "Verifying session..." : "Sign in to AquaSentinel"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="forgot-identifier"
                    className="block text-xs font-semibold text-[#06264B]"
                  >
                    Registered Email or Employee ID
                  </label>
                  <input
                    id="forgot-identifier"
                    name="forgotIdentifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="e.g. AS-WRD-002"
                    className="w-full rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] focus:border-[#1675D1] focus:bg-white focus:outline-none px-4 py-3 text-sm text-[#06264B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1675D1] hover:bg-[#1362B0] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  <Key className="w-4 h-4" />
                  <span>{submitting ? "Requesting..." : "Request password reset"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode("login");
                  }}
                  className="w-full text-xs font-medium text-[#627D98] hover:text-[#06264B] pt-1"
                >
                  Back to sign in
                </button>
              </form>
            )}

            {mode === "reset" && (
              <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-token" className="block text-xs font-semibold text-[#06264B]">
                    Reset Token (Simulated Demo Token)
                  </label>
                  <input
                    id="reset-token"
                    name="resetToken"
                    type="text"
                    required
                    autoComplete="one-time-code"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] px-4 py-3 text-xs font-mono text-[#1675D1]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-new-password" className="block text-xs font-semibold text-[#06264B]">
                    New Password (minimum 8 characters)
                  </label>
                  <input
                    id="reset-new-password"
                    name="newPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter strong new password"
                    className="w-full rounded-xl bg-[#F4F7FA] border border-[#DCE7F4] px-4 py-3 text-sm text-[#06264B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#1675D1] hover:bg-[#1362B0] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submitting ? "Updating..." : "Update password"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode("login");
                  }}
                  className="w-full text-xs font-medium text-[#627D98] hover:text-[#06264B] pt-1"
                >
                  Back to sign in
                </button>
              </form>
            )}

            <div className="rounded-xl bg-[#EAF4FC] border border-[#C9DDF3] px-4 py-3 text-[11px] text-[#334E68] text-center">
              Public self-registration is disabled. Contact a System Administrator
              to provision municipal staff accounts.
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="bg-[#031A35] text-slate-300 border-t border-white/10">
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-4 text-xs flex flex-wrap justify-between gap-2">
          <span>AquaSentinel · Role-Scoped Operations Access</span>
          <span>PBKDF2-HMAC-SHA256 + SQLite Session Ledger</span>
        </div>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F4F7FA] p-8 flex flex-col items-center justify-center gap-6">
          <AquaSentinelLogo variant="full" surface="light" size="md" priority />
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 rounded-2xl bg-[#06264B] animate-pulse" />
            <div className="h-96 rounded-2xl bg-white border border-[#DCE7F4] animate-pulse" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
