"use client";

import Link from "next/link";
import { ArrowLeft, Compass, Drop } from "@phosphor-icons/react";

export default function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-[#F4F7FA] text-[#06264B] flex items-center justify-center px-6 py-16"
    >
      <div className="max-w-lg w-full rounded-2xl bg-white border border-[#DCE7F4] p-8 text-center space-y-6 shadow-[0_14px_36px_rgba(6,38,75,0.08)]">
        <div className="w-12 h-12 rounded-xl bg-[#06264B] flex items-center justify-center mx-auto">
          <Drop className="w-6 h-6 text-[#56B8F5]" weight="fill" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-widest text-[#1675D1]">
            Error 404 · Route Not Found
          </p>
          <h1 className="font-serif-display text-3xl font-bold text-[#06264B]">
            This pipeline node does not exist
          </h1>
          <p className="text-sm text-[#334E68]">
            The requested AquaSentinel path could not be located. Return to the
            public overview or sign in to access operations routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1675D1] hover:bg-[#1362B0] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] hover:bg-[#DCEBFA] px-4 py-2.5 text-sm font-medium text-[#06264B] transition-colors"
          >
            <Compass className="w-4 h-4 text-[#1675D1]" />
            <span>Open Dashboard</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
