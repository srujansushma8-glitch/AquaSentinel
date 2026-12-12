"use client";

import Link from "next/link";
import { ArrowRight, Drop, GithubLogo } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { DASHBOARD_ROUTE, GITHUB_URL } from "@/lib/config";

export function FinalCtaSection() {
  const { isAuthenticated, user } = useAuth();
  const launchHref =
    isAuthenticated && user
      ? user.default_route ?? DASHBOARD_ROUTE
      : `/login?next=${encodeURIComponent(DASHBOARD_ROUTE)}`;

  return (
    <footer id="contact" className="bg-[#061831] text-white border-t border-white/10">
      {/* Compact Evaluation / Contact Strip */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 border-b border-white/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
              AquaSentinel Operations &amp; Evaluation
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-white">
              Ready to inspect the simulated water intelligence dashboard?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              DEMO / SIMULATED Notice: All sample wards, pipeline readings, maps,
              and alerts are software-generated for evaluation and do not represent
              live municipal sensor deployments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={launchHref}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B75FF] hover:bg-[#3388FF] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors"
            >
              <span>Launch Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0D2B52] hover:bg-[#13386B] border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors"
            >
              <span>Role Sign In</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Footer Bar matching IMAGE 2 */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#0D2B52] border border-[#389BFF]/40 flex items-center justify-center">
              <Drop className="w-4 h-4 text-[#38BDF8]" weight="fill" />
            </span>
            <span className="text-base font-semibold">
              Aqua<span className="text-[#389BFF]">Sentinel</span>
            </span>
          </Link>
          <p className="text-xs text-slate-400">
            Smarter Water. Stronger Bengaluru. · Predict. Prioritize. Protect.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
          <Link href="/" className="hover:text-white">Home</Link>
          <Link href="/about" className="hover:text-white">About</Link>
          <Link href="/features" className="hover:text-white">Features</Link>
          <Link href="/technology" className="hover:text-white">Technology</Link>
          <Link href="/#contact" className="hover:text-white">Contact</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
        </nav>

        <div className="flex items-center gap-4 text-xs text-slate-400">
          {GITHUB_URL ? (
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="AquaSentinel GitHub repository"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
            >
              <GithubLogo className="w-5 h-5" weight="fill" />
              <span>GitHub</span>
            </a>
          ) : null}
          <span>© 2026 AquaSentinel. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
