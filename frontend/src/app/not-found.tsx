"use client";

import Link from "next/link";
import { ArrowLeft, Compass, Drop } from "@phosphor-icons/react";

export default function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-[#0B1220] text-white flex items-center justify-center px-6 py-16"
    >
      <div className="max-w-lg w-full rounded-2xl bg-[#13213A] border border-[#1E90FF]/30 p-8 text-center space-y-6">
        <div className="w-12 h-12 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/40 flex items-center justify-center mx-auto">
          <Drop className="w-6 h-6 text-[#00D4FF]" weight="fill" />
        </div>

        <div className="space-y-2">
          <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
            Error 404 · Route Not Found
          </p>
          <h1 className="heading-4 text-white">
            This pipeline node does not exist
          </h1>
          <p className="body-6 text-slate-300">
            The requested AquaSentinel path could not be located. Return to the
            public overview or sign in to access operations routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] px-4 py-2 button-sm text-white motion-aqua-hover"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 hover:border-[#00D4FF] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] px-4 py-2 button-sm text-slate-200 motion-aqua-hover"
          >
            <Compass className="w-4 h-4 text-[#00D4FF]" />
            <span>Open Dashboard</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
