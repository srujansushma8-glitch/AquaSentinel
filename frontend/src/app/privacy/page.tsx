import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#0B1220] text-white">
      <Navbar />
      <main id="main-content" className="flex-1 pt-28 pb-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-3xl mx-auto rounded-2xl bg-[#13213A] border border-[#1E90FF]/25 p-8 space-y-6">
          <div className="space-y-2">
            <p className="caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              Governance &amp; Privacy
            </p>
            <h1 className="heading-3 text-white">Privacy Policy</h1>
            <p className="caption-2 text-slate-400">
              AquaSentinel Hackathon Prototype · Effective December 2026
            </p>
          </div>

          <section className="space-y-3 body-6 text-slate-300">
            <h2 className="title-2 text-white">1. Synthetic Simulation Telemetry</h2>
            <p>
              All hydraulic readings, node topologies, ward boundaries, population
              counts, hospitals, and schools displayed across AquaSentinel are
              software simulated datasets generated via WNTR and deterministic
              adapters. No physical Bengaluru municipal utility data or citizen
              personal telemetry is collected.
            </p>
          </section>

          <section className="space-y-3 body-6 text-slate-300">
            <h2 className="title-2 text-white">2. Session Storage &amp; Access Control</h2>
            <p>
              Authentication tokens are issued as opaque session identifiers stored
              in SQLite with PBKDF2 SHA 256 hashed credentials and optional browser
              cookie or local storage persistence depending on user choice during
              sign in. No third party analytics trackers receive user identity records.
            </p>
          </section>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 px-4 py-2 button-sm text-[#00D4FF] hover:text-white"
            >
              Return to AquaSentinel Home
            </Link>
          </div>
        </div>
      </main>
      <FinalCtaSection />
    </div>
  );
}
