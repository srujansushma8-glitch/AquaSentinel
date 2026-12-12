"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Drop,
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
import type { DemoAccountInfo, RoleName } from "@/types/auth";

const ROLE_ICON: Record<RoleName, React.ComponentType<{ className?: string; weight?: "regular" | "duotone" | "fill" | "bold" }>> = {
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

  useEffect(() => {
    let active = true;
    apiClient
      .getDemoAccounts()
      .then((res) => {
        if (!active || !res.demo_enabled) return;
        setDemoAccounts(res.accounts);
        setDemoNotice(res.notice);
      })
      .catch(() => {
        // Backend offline or demo mode disabled
      });
    return () => {
      active = false;
    };
  }, []);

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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        err instanceof ApiClientError
          ? err.message
          : "Sign in failed. Verify your credentials and backend connection."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (role: RoleName) => {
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
        err instanceof ApiClientError
          ? err.message
          : "Simulated demo sign in failed. Check FastAPI on port 8000."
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
    <div className="min-h-dvh bg-[#0B1220] text-white flex flex-col justify-between">
      {/* Top Bar */}
      <header className="max-w-[1200px] w-full mx-auto px-6 pt-6 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
        >
          <span className="w-9 h-9 rounded-lg bg-[#13213A] border border-[#1E90FF]/40 flex items-center justify-center">
            <Drop className="w-5 h-5 text-[#00D4FF]" weight="fill" />
          </span>
          <span className="heading-6">
            <span className="text-white">Aqua</span>
            <span className="text-[#1E90FF]">Sentinel</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-3 py-2 button-sm text-slate-200 hover:text-white motion-aqua-hover"
        >
          <ArrowLeft className="w-4 h-4 text-[#00D4FF]" />
          <span>Back to Landing Page</span>
        </Link>
      </header>

      {/* Main Split Workspace */}
      <main
        id="main-content"
        className="max-w-[1200px] w-full mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
      >
        {/* Left: Portal Context + Simulated Hackathon Accounts */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: AQUA_EASE }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-[#13213A] border border-[#1E90FF]/35 px-4 py-2 caption-3 font-mono text-[#00D4FF]">
            <Lock className="w-4 h-4" />
            <span>Role Scoped Operations Portal · No Public Registration</span>
          </div>

          <h1 className="heading-3 sm:heading-2 text-white max-w-[680px]">
            Secure console access for municipal water infrastructure teams
          </h1>

          <p className="body-3 text-slate-300 max-w-[680px]">
            Sign in with your municipal email address or employee ID. Every
            dashboard module and FastAPI route enforces strict role and ward
            permissions on the server.
          </p>

          {/* Simulated Accounts Panel — Zero Frontend Passwords */}
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 title-4 text-white">
                <UserCheck className="w-4 h-4 text-[#22C55E]" weight="duotone" />
                <span>Simulated Demo Accounts (Hackathon Judging)</span>
              </div>
              <span className="caption-4 font-mono rounded-full bg-[#0F1A2E] border border-[#1E90FF]/35 px-3 py-1 text-[#00D4FF]">
                Simulated Roles
              </span>
            </div>

            <p className="caption-2 text-slate-300">
              {demoNotice ||
                "Choose any simulated role below to inspect protected ward and repair routes directly without exposing production credentials."}
            </p>

            {demoAccounts.length > 0 ? (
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
                      className="text-left rounded-xl bg-[#0F1A2E] hover:bg-[#172845] active:scale-[0.98] border border-[#1E90FF]/25 hover:border-[#00D4FF] p-3 space-y-1 motion-aqua-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 title-5 text-white">
                          <Icon className="w-4 h-4 text-[#00D4FF]" weight="duotone" />
                          <span>{acc.role_label}</span>
                        </span>
                        <span className="caption-5 font-mono text-slate-400">
                          {busy ? "Signing in" : acc.employee_id}
                        </span>
                      </div>
                      <p className="caption-5 text-slate-400">{acc.scope_summary}</p>
                      <p className="caption-5 font-mono text-[#00D4FF]">
                        {acc.email} · {acc.default_route}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 animate-pulse p-3"
                  />
                ))}
              </div>
            )}
          </div>
        </motion.section>

        {/* Right: Sign In / Recovery Card */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: AQUA_EASE }}
          className="lg:col-span-6 flex lg:justify-end"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#13213A] border border-[#1E90FF]/40 p-6 sm:p-8 shadow-[0_20px_48px_rgba(2,6,23,0.72)] space-y-6">
            <div>
              <h2 className="heading-5 text-white">
                {mode === "login"
                  ? "Operator sign in"
                  : mode === "forgot"
                    ? "Request password reset"
                    : "Choose a new password"}
              </h2>
              <p className="caption-2 text-slate-400 mt-1">
                {mode === "login"
                  ? "Enter your assigned Email or Employee ID and password."
                  : mode === "forgot"
                    ? "Submit your account email or employee ID to issue a simulated token."
                    : "Enter the single use token and a password of at least eight characters."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#2B1622] border border-[#FF5A5F] px-4 py-3 caption-2 text-rose-200"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-xl bg-[#112A27] border border-[#22C55E] px-4 py-3 caption-2 text-emerald-200 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" weight="fill" />
                <span>{notice}</span>
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="login-identifier"
                    className="block title-5 text-slate-200"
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
                    placeholder="ward.eng@aquasentinel.demo or AS-WRD-002"
                    className="w-full rounded-xl bg-[#09101D] border border-[#1E90FF]/30 focus:border-[#00D4FF] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]/40 px-4 py-3 body-6 text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="login-password"
                    className="block title-5 text-slate-200"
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
                      className="w-full rounded-xl bg-[#09101D] border border-[#1E90FF]/30 focus:border-[#00D4FF] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]/40 px-4 py-3 pr-11 body-6 text-white placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#00D4FF] rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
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

                <div className="flex items-center justify-between caption-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#1E90FF]/40 bg-[#09101D] text-[#1E90FF]"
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
                    className="text-[#00D4FF] hover:text-white motion-aqua-hover"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoadingRole !== null}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-4 py-3 button-md text-white motion-aqua-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                >
                  <span>{submitting ? "Verifying session..." : "Sign in to AquaSentinel"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="forgot-identifier"
                    className="block title-5 text-slate-200"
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
                    className="w-full rounded-xl bg-[#09101D] border border-[#1E90FF]/30 focus:border-[#00D4FF] focus:outline-none px-4 py-3 body-6 text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-4 py-3 button-md text-white disabled:opacity-60"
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
                  className="w-full caption-2 text-slate-300 hover:text-white pt-1"
                >
                  Back to sign in
                </button>
              </form>
            )}

            {mode === "reset" && (
              <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="reset-token" className="block title-5 text-slate-200">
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
                    className="w-full rounded-xl bg-[#09101D] border border-[#1E90FF]/30 px-4 py-3 caption-4 font-mono text-[#00D4FF]"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="reset-new-password" className="block title-5 text-slate-200">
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
                    className="w-full rounded-xl bg-[#09101D] border border-[#1E90FF]/30 px-4 py-3 body-6 text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] px-4 py-3 button-md text-white disabled:opacity-60"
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
                  className="w-full caption-2 text-slate-300 hover:text-white pt-1"
                >
                  Back to sign in
                </button>
              </form>
            )}

            <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/20 px-4 py-3 caption-5 text-slate-400 text-center">
              Public self registration is disabled. Contact a System Administrator
              to provision municipal staff accounts.
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="max-w-[1200px] w-full mx-auto px-6 pb-6 caption-5 text-slate-500 flex flex-wrap justify-between gap-2">
        <span>AquaSentinel · Role Scoped Operations Access</span>
        <span>PBKDF2 HMAC SHA 256 + SQLite Session Ledger</span>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#0B1220] text-white p-8 flex items-center justify-center">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-80 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 animate-pulse" />
            <div className="h-96 rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 animate-pulse" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
