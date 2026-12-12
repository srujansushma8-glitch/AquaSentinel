"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ClockCountdown,
  Drop,
  Leaf,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { AQUA_EASE, SectionReveal } from "@/components/ui/AquaMotion";

const IMPACT_ITEMS = [
  {
    icon: Drop,
    title: "Reliable Water Access",
    color: "#1B75FF",
    bg: "#E6F0FD",
  },
  {
    icon: Leaf,
    title: "Reduced Water Wastage",
    color: "#16A34A",
    bg: "#E6F7ED",
  },
  {
    icon: ClockCountdown,
    title: "Faster Repair Prioritization",
    color: "#0284C7",
    bg: "#E3F4FD",
  },
  {
    icon: ShieldCheck,
    title: "Protection of Essential Services",
    color: "#0A2342",
    bg: "#E7EDF6",
  },
];

export function ImpactSection() {
  const { isAuthenticated } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const impactHref = isAuthenticated
    ? "/impact"
    : `/login?next=${encodeURIComponent("/impact")}`;

  return (
    <section
      id="our-impact"
      className="relative overflow-hidden bg-[#EAF2FB] text-[#0A2342] py-14 sm:py-20 border-t border-[#D7E4F3]"
    >
      {/* Right Water Treatment Plant Backdrop matching IMAGE 2 */}
      <div
        className="hidden lg:block absolute inset-y-0 right-0 w-[44%] pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="/images/water-treatment-plant.jpg"
          alt="Aerial municipal water treatment facility with circular clarifier basins"
          className="w-full h-full object-cover opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #EAF2FB 0%, rgba(234,242,251,0.72) 34%, rgba(234,242,251,0.08) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy Block matching IMAGE 2 */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1B75FF]">
                  Our Impact
                </span>
                <span className="h-[1px] w-14 bg-[#BFD5EE]" aria-hidden="true" />
              </div>

              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#0A2342]">
                Building a Water-Secure Bengaluru
              </h2>

              <p className="text-sm sm:text-base leading-relaxed text-[#475972]">
                Smarter monitoring. Less water waste. A more resilient city for
                future generations.{" "}
                <span className="font-mono text-xs text-[#1B75FF]">
                  (DEMO / SIMULATED targets)
                </span>
              </p>

              <div className="pt-1">
                <Link
                  href={impactHref}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#1B75FF] hover:bg-[#3388FF] active:scale-[0.98] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all duration-200"
                >
                  <span>Learn More</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            {/* 4 Glass Cards matching IMAGE 2 */}
            <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {IMPACT_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.title}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.08, ease: AQUA_EASE }}
                    whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                    className="rounded-2xl bg-white/90 backdrop-blur-md border border-[#D4E3F4] p-4 flex flex-col items-center text-center justify-center gap-3 shadow-[0_10px_28px_rgba(10,35,66,0.08)] min-h-[152px] transition-shadow duration-200 hover:shadow-[0_14px_32px_rgba(10,35,66,0.12)]"
                  >
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: item.bg }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: item.color }}
                        weight="duotone"
                      />
                    </div>
                    <h3 className="text-xs sm:text-[13px] font-semibold leading-snug text-[#0A2342]">
                      {item.title}
                    </h3>
                  </motion.article>
                );
              })}
            </div>
          </div>

          {/* Mobile / Tablet Treatment Facility Card */}
          <div className="mt-6 lg:hidden overflow-hidden rounded-2xl border border-[#D4E3F4] bg-white p-1.5 shadow-sm">
            <img
              src="/images/water-treatment-plant.jpg"
              alt="Aerial municipal water treatment facility"
              className="w-full h-48 object-cover rounded-xl"
            />
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
