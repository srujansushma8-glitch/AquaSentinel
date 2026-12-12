"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { AQUA_EASE } from "@/components/ui/AquaMotion";

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[#061831] text-white"
    >
      {/* Background: Dark Navy on Left + Realistic Underground Leaking Pipeline on Right */}
      <div className="relative min-h-[460px] sm:min-h-[520px] lg:min-h-[560px] flex items-center">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="/images/hero-pipeline-leak.jpg"
            alt="Excavated earthen trench exposing a large blue flanged underground municipal water pipe with pressurized water leaking from a damaged joint"
            className="w-full h-full object-cover object-right"
          />
          {/* Smooth left-to-right navy gradient preserving crisp text legibility on left & full pipe visibility on right */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, #061831 0%, rgba(6,24,49,0.95) 34%, rgba(6,24,49,0.58) 56%, rgba(6,24,49,0.12) 100%)",
            }}
          />
          {/* Bottom edge grounding into light section transition */}
          <div
            className="absolute inset-x-0 bottom-0 h-16"
            style={{
              background:
                "linear-gradient(180deg, rgba(6,24,49,0) 0%, rgba(6,24,49,0.65) 100%)",
            }}
          />
        </div>

        {/* Left Copy Block matching IMAGE 2 */}
        <div className="relative z-10 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: AQUA_EASE }}
            className="max-w-[560px] space-y-5"
          >
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.06] tracking-tight text-white">
              Predict. Prioritize.
              <br />
              <span className="text-[#2C8EFF]">Protect.</span>
            </h1>

            <p className="text-base sm:text-lg lg:text-xl leading-relaxed text-slate-200 max-w-[440px]">
              Smart Water Infrastructure Intelligence for a Sustainable Bengaluru
            </p>

            <div className="pt-2">
              <a
                href="#about"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1B75FF] hover:bg-[#3388FF] active:scale-[0.98] px-6 py-3 text-sm sm:text-base font-medium text-white shadow-[0_8px_24px_rgba(27,117,255,0.38)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                <span>Learn More</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
