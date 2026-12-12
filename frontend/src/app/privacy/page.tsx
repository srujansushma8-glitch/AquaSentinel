import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F7FA] text-[#06264B]">
      <Navbar />
      <main id="main-content" className="flex-1 pt-12 pb-20 px-6 sm:px-8 lg:px-12">
        <div className="max-w-3xl mx-auto rounded-2xl bg-white border border-[#DCE7F4] p-8 space-y-6 shadow-[0_14px_36px_rgba(6,38,75,0.06)]">
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-widest text-[#1675D1]">
              Governance &amp; Privacy
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#06264B]">
              Privacy Policy
            </h1>
            <p className="text-xs text-[#627D98]">
              AquaSentinel Evaluation Prototype · Effective December 2026
            </p>
          </div>

          <section className="space-y-2 text-sm text-[#334E68]">
            <h2 className="text-base font-bold text-[#06264B]">1. Synthetic Simulation Telemetry</h2>
            <p>
              All hydraulic readings, node topologies, ward boundaries, population
              counts, hospitals, and schools displayed across AquaSentinel are
              software-simulated datasets generated via WNTR and deterministic
              adapters. No physical municipal utility data or citizen personal
              telemetry is collected.
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#334E68]">
            <h2 className="text-base font-bold text-[#06264B]">2. Session Storage &amp; Access Control</h2>
            <p>
              Authentication tokens are issued as opaque session identifiers stored
              in SQLite with PBKDF2-SHA256 hashed credentials and browser session
              persistence depending on user selection during sign-in. No third-party
              analytics trackers receive user identity records.
            </p>
          </section>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center rounded-lg bg-[#EAF4FC] border border-[#B8D4EE] px-4 py-2 text-sm font-medium text-[#06264B] hover:bg-[#DCEBFA]"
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
