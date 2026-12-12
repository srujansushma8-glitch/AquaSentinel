"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  CloudCheck,
  Drop,
  Play,
  Scales,
  Warning,
  Wrench,
} from "@phosphor-icons/react";
import { DASHBOARD_ROUTE, fetchPipelineDemoPayload } from "@/lib/config";
import { AQUA_EASE } from "@/components/ui/AquaMotion";

const PILLARS_BAR = [
  {
    title: "Real Time Leak Detection",
    detail: "Residual comparison filters valve shifts",
    icon: Drop,
    color: "#1E90FF",
  },
  {
    title: "Equity Based Prioritization",
    detail: "Weighted for hospitals and schools",
    icon: Scales,
    color: "#00D4FF",
  },
  {
    title: "Offline First Monitoring",
    detail: "IndexedDB outbox plus SQLite WAL",
    icon: CloudCheck,
    color: "#22C55E",
  },
  {
    title: "Smart Repair Recommendations",
    detail: "Valve isolation and skill matched crews",
    icon: Wrench,
    color: "#F5A524",
  },
];

const SPRAY_DROPLETS = [
  { left: "48.8%", delay: "0s", duration: "1.6s" },
  { left: "49.5%", delay: "0.35s", duration: "1.8s" },
  { left: "50.2%", delay: "0.15s", duration: "1.5s" },
  { left: "51.0%", delay: "0.55s", duration: "1.9s" },
  { left: "51.7%", delay: "0.85s", duration: "1.7s" },
];

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [clockText, setClockText] = useState("14:32");
  const [liveWard, setLiveWard] = useState("Ward 2 · Simulated");
  const [liveScore, setLiveScore] = useState(92);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void fetchPipelineDemoPayload<{
      prioritization?: { ranked_incidents?: Array<{ priority_score?: number; ward_id?: string }> };
    }>(controller.signal).then((data) => {
      if (!active || !data?.prioritization?.ranked_incidents?.length) return;
      const top = data.prioritization.ranked_incidents[0];
      if (top?.priority_score) setLiveScore(Math.round(top.priority_score));
      if (top?.ward_id) {
        setLiveWard(`${top.ward_id.replace("_", " ")} · Simulated`);
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex flex-col bg-[#0B1220] overflow-hidden"
    >
      {/* =====================================================================
          UNOBSTRUCTED 3 LAYER BENGALURU STREET & UNDERGROUND PIPELINE STAGE
          Upper Stage: Realistic Street, Copy & Floating Monitoring Card
          Lower Stage (Completely Unobstructed): Excavated Soil, Blue Pipe & Leak
         ===================================================================== */}
      <div className="relative min-h-[780px] lg:min-h-[860px] flex flex-col justify-between pt-24 pb-8">
        {/* Background Urban Road + Underground Pipeline Cutaway */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="/images/hero-bengaluru-cutaway.jpg"
            alt="Bengaluru urban road above excavated soil exposing a large blue municipal water pipe with an active leak"
            className="w-full h-full object-cover object-[center_64%]"
          />
          {/* Controlled contrast wash behind top/left typography ONLY; keep pipe bright and visible */}
          <div className="absolute inset-x-0 top-0 h-[56%] bg-[#0B1220]/68" />
        </div>

        {/* Animated Underground Pipe Flow, Manhole Telemetry Beam & Water Spray */}
        <div
          className="hidden md:block absolute inset-0 z-[2] pointer-events-none"
          aria-hidden="true"
        >
          {/* Pavement Manhole Radar Ping */}
          <div className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: [0.85, 2.1], opacity: [0.75, 0] }
              }
              transition={{ duration: 2.6, repeat: Infinity, ease: AQUA_EASE }}
              className="w-24 h-7 rounded-full border-2 border-[#00D4FF]"
            />
          </div>

          {/* Vertical Sensor Telemetry Pulse Connecting Street Manhole to Pipe */}
          <div className="absolute left-1/2 top-[53%] -translate-x-1/2 w-[3px] h-[18%] bg-[#00D4FF]/40 rounded-full overflow-hidden">
            <motion.div
              animate={
                prefersReducedMotion ? undefined : { y: ["-100%", "140%"] }
              }
              transition={{ duration: 1.8, repeat: Infinity, ease: AQUA_EASE }}
              className="w-full h-10 bg-[#00D4FF]"
            />
          </div>

          {/* Subterranean Pipe Water Flow Vector Overlay */}
          <svg
            viewBox="0 0 1920 200"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-[13%] h-[110px] w-full opacity-80"
          >
            <path
              d="M0,104 L1920,104"
              stroke="#00D4FF"
              strokeWidth="4"
              strokeDasharray="24 20"
              className={prefersReducedMotion ? "" : "animate-water-flow"}
            />
            <circle cx="960" cy="104" r="14" fill="#FF5A5F" fillOpacity="0.28" />
            <circle cx="960" cy="104" r="6" fill="#00D4FF" />
          </svg>

          {/* Animated Escaping Water Droplets at Pipe Fracture */}
          {!prefersReducedMotion &&
            SPRAY_DROPLETS.map((drop, i) => (
              <span
                key={i}
                style={{
                  left: drop.left,
                  top: "74%",
                  animation: `droplet-fall ${drop.duration} cubic-bezier(0.22,1,0.36,1) ${drop.delay} infinite`,
                }}
                className="absolute w-1.5 h-3.5 rounded-full bg-[#38BDF8]"
              />
            ))}
        </div>

        {/* TOP STAGE CONTENT: Left Copy (max-w 680px) + Right Floating Monitor Card */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Copy Column — Strictly capped at 680px per skill.md B5 */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: AQUA_EASE }}
              className="lg:col-span-7 max-w-[680px] space-y-6"
            >
              {/* Proof & Simulation Pill */}
              <div className="inline-flex items-center gap-2 rounded-full bg-[#13213A]/90 border border-[#1E90FF]/40 px-4 py-2">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <span className="caption-3 text-slate-200 tracking-wide">
                  45 virtual nodes · 180 min faster hospital protection · Simulated ward
                </span>
              </div>

              {/* Hero Display Heading (B1 Heading 1 + B5 Left-to-Right Text Gradient) */}
              <div className="space-y-3">
                <p className="title-1 text-[#00D4FF] font-semibold">
                  AquaSentinel Intelligence Platform
                </p>
                <h1 className="heading-3 sm:heading-2 lg:heading-1 hero-heading-gradient">
                  Predict.
                  <br />
                  Prioritize.
                  <br />
                  Protect.
                </h1>
              </div>

              {/* Concise Outcome Subheadline (capped at 680px) */}
              <p className="body-2 sm:title-2 text-slate-200 max-w-[680px]">
                Detect underground municipal water leaks in simulated hydraulic
                networks, rank dispatch by hospital and community impact, and keep
                crews coordinated even offline.
              </p>

              {/* Single Dominant Primary CTA above the fold (skill.md A4 + B2) */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href={DASHBOARD_ROUTE}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-4 py-3 button-md text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                >
                  <Play className="w-4 h-4" weight="fill" />
                  <span>See it in action</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#underground-intelligence"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F1A2E]/90 hover:bg-[#172845] border border-[#1E90FF]/40 px-4 py-3 button-sm text-slate-200 hover:text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                >
                  <span>Inspect pipeline cutaway</span>
                  <ArrowDown className="w-4 h-4 text-[#00D4FF]" />
                </a>
              </div>
            </motion.div>

            {/* Right Floating Telemetry Monitor Card — Kept high above pipe zone */}
            <motion.aside
              aria-label="Simulated live monitoring card"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: AQUA_EASE }}
              className="lg:col-span-5 lg:justify-self-end w-full max-w-md rounded-2xl bg-[#0F1A2E]/92 backdrop-blur-xl border border-[#1E90FF]/40 p-4 shadow-[0_20px_48px_rgba(2,6,23,0.72)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1E90FF]/20">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  <span className="caption-3 text-white">Live Monitoring</span>
                </div>
                <span className="caption-4 font-mono text-slate-300 tabular-nums">
                  Bengaluru Sim · {clockText}
                </span>
              </div>

              <div className="grid grid-cols-12 gap-3 pt-3 items-stretch">
                {/* Embedded Dark Network Mini Topology */}
                <div className="col-span-7 rounded-xl bg-[#09101D] border border-[#1E90FF]/25 p-3 relative min-h-[128px] overflow-hidden">
                  <span className="caption-5 font-mono text-[#00D4FF] block mb-1">
                    Demo data / Simulated ward
                  </span>
                  <svg
                    viewBox="0 0 220 96"
                    className="w-full h-24"
                    aria-hidden="true"
                  >
                    <path
                      d="M16 48 L72 28 L142 36 L204 20 M72 28 L98 76 L168 68 L204 20 M16 48 L98 76"
                      stroke="#1E90FF"
                      strokeWidth="2"
                      strokeOpacity="0.65"
                      fill="none"
                    />
                    <circle cx="16" cy="48" r="4" fill="#00D4FF" />
                    <circle cx="72" cy="28" r="4" fill="#00D4FF" />
                    <circle cx="98" cy="76" r="4" fill="#1E90FF" />
                    <circle cx="204" cy="20" r="4" fill="#22C55E" />
                    <circle
                      cx="142"
                      cy="36"
                      r="11"
                      fill="#FF5A5F"
                      fillOpacity="0.25"
                    />
                    <circle cx="142" cy="36" r="5" fill="#FF5A5F" />
                  </svg>
                </div>

                {/* Alert Priority Readout (Nested radius: 16 - 4 = 12 -> rounded-xl) */}
                <div className="col-span-5 rounded-xl bg-[#13213A] border border-[#FF5A5F]/45 p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[#FF5A5F]">
                      <Warning className="w-4 h-4 shrink-0" weight="fill" />
                      <span className="caption-3">Leak Alert</span>
                    </div>
                    <p className="caption-5 text-slate-300 mt-1">{liveWard}</p>
                  </div>

                  <div>
                    <span className="caption-5 text-slate-400 block">
                      Priority Score
                    </span>
                    <p className="heading-6 text-white tabular-nums">
                      <span className="text-[#FF5A5F]">{liveScore}</span>
                      <span className="caption-2 text-slate-400"> / 100</span>
                    </p>
                  </div>

                  <Link
                    href="/repairs"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1E90FF] hover:bg-[#339CFF] px-2 py-2 button-xsm text-white motion-aqua-hover"
                  >
                    <span>View details</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </motion.aside>
          </div>
        </div>

        {/* Bottom spacer preserving unobstructed view of underground pipe & water spray */}
        <div className="relative z-10 h-64 sm:h-72 lg:h-80 pointer-events-none flex items-end justify-end px-6 sm:px-8 lg:px-12">
          <div className="rounded-xl bg-[#0B1220]/85 backdrop-blur-md border border-[#00D4FF]/35 px-3 py-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF5A5F]" />
            <span className="caption-4 font-mono text-slate-200">
              Subsurface Feeder Fracture · Simulated Cutaway View
            </span>
          </div>
        </div>
      </div>

      {/* CLEAN 4 PILLAR STRIP BELOW CUTAWAY (Zero Obstruction Over Pipeline!) */}
      <div className="bg-[#0F1A2E] border-y border-[#1E90FF]/20">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PILLARS_BAR.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/20 p-4 flex items-center gap-4"
                >
                  <div
                    className="w-10 h-10 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/35 flex items-center justify-center shrink-0"
                  >
                    <Icon
                      className="w-5 h-5"
                      style={{ color: item.color }}
                      weight="duotone"
                    />
                  </div>
                  <div>
                    <h2 className="title-4 text-white">{item.title}</h2>
                    <p className="caption-4 text-slate-400 mt-1">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
