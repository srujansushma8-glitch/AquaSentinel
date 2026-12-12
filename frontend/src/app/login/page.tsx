"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { DemoAccountInfo, RoleName } from "@/types/auth";

const ROLE_ICON: Record<RoleName, React.ComponentType<{ className?: string }>> = {
  system_admin: Shield,
  city_engineer: ShieldCheck,
  ward_engineer: HardHat,
  field_crew: Wrench,
};

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const { user, isAuthenticated, login, demoLogin } = useAuth();

  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<RoleName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Forgot / Reset password state
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Demo accounts fetched from backend (no passwords ever stored in frontend code)
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountInfo[]>([]);
  const [demoNotice, setDemoNotice] = useState<string>("");

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = nextPath && nextPath.startsWith("/") ? nextPath : user.default_route;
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
        // Backend offline or demo disabled
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const defaultRoute = await login(identifier.trim(), password, rememberMe);
      const target = nextPath && nextPath.startsWith("/") ? nextPath : defaultRoute;
      router.push(target);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to sign in. Verify your credentials and backend status."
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
      const target = nextPath && nextPath.startsWith("/") ? nextPath : defaultRoute;
      router.push(target);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Demo sign-in failed. Ensure the FastAPI backend (:8000) is running."
      );
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await apiClient.forgotPassword(forgotIdentifier.trim());
      setNotice(res.message);
      if (res.simulated_reset_token) {
        setResetToken(res.simulated_reset_token);
        setMode("reset");
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to initiate reset.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await apiClient.resetPassword(resetToken.trim(), newPassword);
      setNotice(res.message);
      setNewPassword("");
      setResetToken("");
      setMode("login");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-white relative overflow-hidden flex flex-col justify-between">
      {/* Subtle Background Infrastructure Radial Glows */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 18% 20%, rgba(30, 144, 255, 0.14), transparent 45%), radial-gradient(circle at 82% 78%, rgba(0, 212, 255, 0.12), transparent 45%)",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-full bg-[#0B2A4A]/85 border border-[#1E90FF]/50 flex items-center justify-center shadow-[0_0_16px_rgba(30,144,255,0.3)]">
            <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
              <path
                d="M16 4C16 4 8.5 13.2 8.5 18.8C8.5 23.1 11.9 26.6 16 26.6C20.1 26.6 23.5 23.1 23.5 18.8C23.5 13.2 16 4 16 4Z"
                fill="#1E90FF"
                fillOpacity="0.22"
                stroke="#00D4FF"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 19.8C13.2 18.5 14.8 20.8 16.5 19.3C18 18 19.5 19.8 20.6 18.9"
                stroke="#E0F7FF"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight">
            <span className="text-white">Aqua</span>
            <span className="text-[#1E90FF]">Sentinel</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#00D4FF] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Landing Page
        </Link>
      </header>

      {/* Main Split Container */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Municipal RBAC Context + Simulated Demo Accounts */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F1D34] border border-[#1E90FF]/35 text-xs font-mono text-[#00D4FF]">
            <Lock className="w-3.5 h-3.5" />
            Role-Based Operations Portal • No Public Sign-Up
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Secure access for municipal{" "}
            <span className="text-[#00D4FF]">water infrastructure teams</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            Sign in with your assigned municipal email or employee ID. Every
            dashboard view and FastAPI endpoint enforces role and ward/crew
            access boundaries.
          </p>

          {/* Demo Accounts Panel (Hackathon Judging — Zero Frontend Passwords) */}
          <div className="rounded-2xl bg-[#0F1D34]/80 border border-[#1E90FF]/30 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <UserCheck className="w-4 h-4 text-[#22C55E]" />
                <span>Simulated Demo Accounts (Hackathon Judging)</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1E90FF]/15 text-[#00D4FF] border border-[#1E90FF]/30">
                Simulated Roles
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {demoNotice ||
                "Select any simulated role below to test role-scoped dashboards and API permissions without exposing production credentials."}
            </p>

            {demoAccounts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {demoAccounts.map((acc) => {
                  const Icon = ROLE_ICON[acc.role] ?? Shield;
                  const busy = demoLoadingRole === acc.role;
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={demoLoadingRole !== null || submitting}
                      onClick={() => void handleDemoSignIn(acc.role)}
                      className="group text-left rounded-xl bg-[#0B1220]/90 hover:bg-[#0B2A4A]/80 border border-sky-400/20 hover:border-[#00D4FF]/60 p-3 transition-all disabled:opacity-60"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white group-hover:text-[#00D4FF]">
                          <Icon className="w-3.5 h-3.5 text-[#1E90FF]" />
                          {acc.role_label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {busy ? "Signing in..." : acc.employee_id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        {acc.scope_summary}
                      </p>
                      <p className="mt-1.5 text-[10px] font-mono text-[#00D4FF]/90">
                        {acc.email} → {acc.default_route}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs font-mono text-amber-300/90">
                Demo account list loads once backend FastAPI (:8000) is reachable.
              </p>
            )}
          </div>
        </motion.div>

        {/* Right: Elegant Login / Forgot Password Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:col-span-6 flex lg:justify-end"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0F1D34]/90 backdrop-blur-xl border border-[#1E90FF]/40 shadow-[0_0_48px_rgba(30,144,255,0.18)] p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {mode === "login"
                  ? "Operator Sign In"
                  : mode === "forgot"
                    ? "Reset Password Request"
                    : "Set New Password"}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {mode === "login"
                  ? "Enter your Email or Employee ID and password."
                  : mode === "forgot"
                    ? "Enter your account email or employee ID to issue a reset token."
                    : "Enter the single-use reset token and choose a strong password."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-[#FF5A5F]/15 border border-[#FF5A5F]/45 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 px-3.5 py-2.5 text-xs text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="block text-xs font-semibold text-slate-200 mb-1.5"
                  >
                    Email or Employee ID
                  </label>
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. ward.eng@aquasentinel.demo or AS-WRD-002"
                    className="w-full rounded-xl bg-[#08101E] border border-sky-400/25 focus:border-[#00D4FF] focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-200 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl bg-[#08101E] border border-sky-400/25 focus:border-[#00D4FF] focus:outline-none px-3.5 py-2.5 pr-11 text-sm text-white placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#00D4FF]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-sky-400/30 bg-[#08101E] text-[#1E90FF]"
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
                    className="text-[#00D4FF] hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoadingRole !== null}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] hover:from-[#339CFF] hover:to-[#00D4FF] text-white font-semibold text-sm shadow-[0_0_24px_rgba(30,144,255,0.4)] transition-all disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to AquaSentinel</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-identifier"
                    className="block text-xs font-semibold text-slate-200 mb-1.5"
                  >
                    Registered Email or Employee ID
                  </label>
                  <input
                    id="forgot-identifier"
                    type="text"
                    required
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="e.g. AS-WRD-002"
                    className="w-full rounded-xl bg-[#08101E] border border-sky-400/25 focus:border-[#00D4FF] focus:outline-none px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] text-white font-semibold text-sm disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{submitting ? "Requesting..." : "Request Password Reset"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode("login");
                  }}
                  className="w-full text-xs text-slate-300 hover:text-white pt-1"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}

            {mode === "reset" && (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Reset Token (Simulated Demo Token)
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full rounded-xl bg-[#08101E] border border-sky-400/25 px-3.5 py-2 text-xs font-mono text-[#00D4FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    New Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter strong new password"
                    className="w-full rounded-xl bg-[#08101E] border border-sky-400/25 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] text-white font-semibold text-sm disabled:opacity-60"
                >
                  {submitting ? "Updating..." : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="w-full text-xs text-slate-300 hover:text-white pt-1"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-sky-400/15 text-[11px] text-slate-400 text-center">
              Public account creation is disabled. Contact a System Administrator
              for municipal onboarding.
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-5 sm:px-8 pb-6 text-[11px] text-slate-500 flex flex-wrap justify-between gap-2">
        <span>AquaSentinel • Role-Based Operations Security</span>
        <span>PBKDF2-HMAC-SHA256 + SQLite Session Ledger</span>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B1220] text-white flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#1E90FF]/30 border-t-[#00D4FF] animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
