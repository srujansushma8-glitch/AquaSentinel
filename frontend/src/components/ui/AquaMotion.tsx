"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export const AQUA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SectionReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 32 }}
      whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.65, delay, ease: AQUA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mandatory Tagline Reveal Section (skill.md B11):
 * Words start muted at 28% opacity and illuminate one by one in reading order
 * using IntersectionObserver per word on the weighted deceleration curve.
 */
function WordToken({
  word,
  accent,
  reducedMotion,
}: {
  word: string;
  accent?: boolean;
  reducedMotion: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [lit, setLit] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setLit(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setLit(true);
            observer.disconnect();
          }
        }
      },
      {
        rootMargin: "0px 0px -18% 0px",
        threshold: 0.25,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  return (
    <span
      ref={ref}
      className="inline-block transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{
        opacity: lit ? 1 : 0.28,
        color: accent ? "#00D4FF" : "#FFFFFF",
      }}
    >
      {word}
    </span>
  );
}

const TAGLINE_LINES: { words: { text: string; accent?: boolean }[] }[] = [
  {
    words: [
      { text: "A" },
      { text: "leaking" },
      { text: "feeder" },
      { text: "outside" },
      { text: "a" },
      { text: "hospital", accent: true },
    ],
  },
  {
    words: [
      { text: "should" },
      { text: "never" },
      { text: "wait" },
      { text: "behind" },
      { text: "an" },
      { text: "empty" },
      { text: "pipe.", accent: true },
    ],
  },
];

export function TaglineRevealSection() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-label="Core platform promise"
      className="bg-[#0F1A2E] py-20 sm:py-24 border-y border-[#1E90FF]/15"
    >
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-widest text-[#00D4FF] mb-4">
            Our Guiding Standard
          </p>
          <h2 className="heading-3 sm:heading-2 flex flex-col gap-3">
            {TAGLINE_LINES.map((line, li) => (
              <span key={li} className="flex flex-wrap gap-x-3 gap-y-2">
                {line.words.map((item, wi) => (
                  <WordToken
                    key={`${li}-${wi}`}
                    word={item.text}
                    accent={item.accent}
                    reducedMotion={prefersReducedMotion}
                  />
                ))}
              </span>
            ))}
          </h2>
          <p className="body-3 text-slate-300 mt-6">
            AquaSentinel ranks repairs by human vulnerability alongside hydraulic
            confidence so emergency crews protect critical community lifelines
            before raw volume metrics.
          </p>
        </div>
      </div>
    </section>
  );
}
