"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Cloud,
  Droplet,
  Play,
  Scale,
  Wrench,
} from "lucide-react";
import { API_BASE_URL, DASHBOARD_ROUTE } from "@/lib/config";

const FEATURE_STRIP_ITEMS = [
  {
    title: "Real-Time",
    subtitle: "Leak Detection",
    icon: Droplet,
    iconColor: "text-[#1E90FF]",
    iconBg: "bg-[#1E90FF]/15 border-[#1E90FF]/35",
  },
  {
    title: "Equity-Based",
    subtitle: "Prioritization",
    icon: Scale,
    iconColor: "text-[#00D4FF]",
    iconBg: "bg-[#00D4FF]/15 border-[#00D4FF]/35",
  },
  {
    title: "Offline-First",
    subtitle: "Monitoring",
    icon: Cloud,
    iconColor: "text-[#1E90FF]",
    iconBg: "bg-[#1E90FF]/15 border-[#1E90FF]/35",
  },
  {
    title: "Smart Repair",
    subtitle: "Recommendations",
    icon: Wrench,
    iconColor: "text-[#00D4FF]",
    iconBg: "bg-[#00D4FF]/15 border-[#00D4FF]/35",
  },
];

const SPRAY_DROPLETS = [
  { left: "48.6%", delay: "0s", duration: "1.7s" },
  { left: "49.4%", delay: "0.35s", duration: "1.9s" },
  { left: "50.1%", delay: "0.15s", duration: "1.6s" },
  { left: "50.9%", delay: "0.6s", duration: "2.0s" },
  { left: "51.7%", delay: "0.9s", duration: "1.8s" },
];

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);
  const [clockText, setClockText] = useState("14:32");
  const [liveWard, setLiveWard] = useState("Ward 2 (Simulated)");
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
    let mounted = true;
    fetch(`${API_BASE_URL}/pipeline/demo?seed=42&node_count=45`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted || !data?.prioritization?.ranked_incidents?.length) return;
        const top = data.prioritization.ranked_incidents[0];
        if (top?.priority_score) setLiveScore(Math.round(top.priority_score));
        if (top?.ward_id) setLiveWard(`${top.ward_id.replace("_", " ")} (Simulated)`);
      })
      .catch(() => {
        // Keep default simulated Ward 2 / 92 demo values cleanly
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex flex-col bg-[#0B1220] overflow-hidden"
    >
      {/* =====================================================================
          UNOBSTRUCTED 3-LAYER VISUAL CUTAWAY STAGE
          Layer 1: Bengaluru Street & Manhole (0–52%)
          Layer 2: Excavated Soil Strata (50–68%)
          Layer 3: Large Blue Flanged Water Pipe & Leak Spray (64–100%)
          NOTE: Zero feature strips sit over the pipe!
         ===================================================================== */}
      <div className="relative min-h-[760px] lg:min-h-[820px] xl:min-h-[860px] flex flex-col justify-between pt-[76px]">
        {/* Background Cutaway Scene */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: bgY }}
          className="absolute inset-0 z-0 pointer-events-none"
        >
          <img
            src="/images/hero-bengaluru-cutaway.jpg"
            alt="Bengaluru urban street above an excavated soil cutaway exposing a large leaking blue municipal water pipeline"
            className="w-full h-full object-cover object-[center_62%]"
          />
          {/* Scrim ONLY on the top/left behind hero copy so the entire lower underground pipe & leak remain crystal clear and bright */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/82 via-[#0B1220]/25 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#070E1A]/75 to-transparent" />
          {/* Gentle brightness boost over the underground pipe band for unmistakable clarity */}
          <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#0B1220]/55 via-transparent to-transparent" />
        </motion.div>

        {/* Animated Telemetry Beam & Flowing Pipe Water Overlay (Unobstructed!) */}
        <div
          className="hidden lg:block absolute inset-0 z-[2] pointer-events-none"
          aria-hidden="true"
        >
          {/* Layer 1 -> Layer 2: Pavement Manhole Radar (centered at manhole) */}
          <div className="absolute left-1/2 top-[53.5%] -translate-x-1/2 -translate-y-1/2">
            <div className="w-40 h-11 rounded-full border border-[#00D4FF]/65 shadow-[0_0_18px_rgba(0,212,255,0.45)]" />
            <div className="absolute inset-0 w-40 h-11 rounded-full border border-[#1E90FF]/70 animate-ripple-expand" />
          </div>

          {/* Pulsing Vertical Monitoring Connection (Surface Manhole -> Buried Pipe) */}
          <div className="absolute left-1/2 top-[53.5%] h-[23%] -translate-x-1/2 flex flex-col items-center">
            <div className="w-[3px] h-full rounded-full bg-gradient-to-b from-[#00D4FF] via-[#1E90FF] to-[#00D4FF] animate-signal-pulse" />
            <div className="absolute inset-y-0 w-5 bg-[#00D4FF]/25 blur-md" />
            {!prefersReducedMotion && (
              <motion.span
                animate={{ y: ["0%", "100%"], opacity: [0, 1, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-0 w-2 h-2 rounded-full bg-white shadow-[0_0_10px_#00D4FF]"
              />
            )}
          </div>

          {/* Layer 3: Buried Pipe Sensor Target & Flowing Water Line */}
          <div className="absolute left-1/2 top-[76.5%] -translate-x-1/2 -translate-y-1/2">
            <div className="w-44 h-12 rounded-full border border-[#00D4FF]/80 shadow-[0_0_22px_rgba(30,144,255,0.55)]" />
            <div className="absolute -inset-3 rounded-xl border-x-2 border-[#00D4FF]/60" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[82vw] max-w-[1260px] h-[2px] bg-gradient-to-r from-transparent via-[#00D4FF]/75 to-transparent" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#00D4FF] shadow-[0_0_18px_#00D4FF]" />
          </div>

          {/* Natural Water Spray Droplets & Trench Puddle Reflection Shimmer */}
          {!prefersReducedMotion &&
            SPRAY_DROPLETS.map((drop, i) => (
              <span
                key={i}
                style={{
                  left: drop.left,
                  animationDelay: drop.delay,
                  animationDuration: drop.duration,
                }}
                className="absolute top-[78%] w-[2.5px] h-5 rounded-full bg-gradient-to-b from-cyan-100/95 via-sky-200/75 to-transparent animate-droplet-fall"
              />
            ))}
          <div className="absolute left-1/2 bottom-3 -translate-x-1/2 w-96 h-10 rounded-full bg-[#00D4FF]/15 blur-xl animate-caustic-drift" />
        </div>

        {/* Top-to-Mid Foreground Content: Positioned in the upper ~50% so the buried pipeline stays 100% open! */}
        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 w-full pt-4 pb-12 lg:pb-36">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left Hero Copy */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-4"
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0B1220]/85 border border-slate-400/25 backdrop-blur-md text-xs font-medium text-slate-100 shadow-lg">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E]" />
                </span>
                Smart Water. Smarter Tomorrow.
              </div>

              <div>
                <h1 className="text-5xl sm:text-6xl xl:text-[70px] font-extrabold tracking-tight leading-[1.02] drop-shadow-sm">
                  <span className="text-white">Aqua</span>
                  <span className="text-[#1E90FF]">Sentinel</span>
                </h1>
                <p className="mt-2 text-2xl sm:text-3xl xl:text-[34px] font-bold tracking-tight">
                  <span className="text-white">Predict. Prioritize. </span>
                  <span className="text-[#FF5A5F]">Protect.</span>
                </p>
              </div>

              <p className="text-sm sm:text-base text-slate-100/95 leading-relaxed max-w-lg drop-shadow-sm">
                An intelligent water infrastructure platform that detects leaks,
                prioritizes repairs based on human impact, and helps keep water
                supply reliable.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href={DASHBOARD_ROUTE}
                  className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] hover:from-[#339CFF] hover:to-[#00D4FF] text-white font-semibold text-sm sm:text-base shadow-[0_0_24px_rgba(30,144,255,0.5)] hover:shadow-[0_0_32px_rgba(0,212,255,0.65)] hover:-translate-y-0.5 transition-all"
                >
                  <span className="w-6 h-6 rounded-full bg-white text-[#1E90FF] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Play className="w-3 h-3 fill-current ml-0.5" />
                  </span>
                  <span>See It in Action</span>
                </Link>

                <a
                  href="#about"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0B1220]/80 hover:bg-[#0B2A4A]/90 border border-slate-300/35 hover:border-[#00D4FF]/60 text-white font-medium text-sm sm:text-base backdrop-blur-md transition-all"
                >
                  <span>Learn More</span>
                  <ArrowDown className="w-4 h-4 text-slate-200" />
                </a>
              </div>
            </motion.div>

            {/* Right Floating Live Monitoring Card (compact in upper-right so lower pipe cutaway stays unobstructed) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex lg:justify-end"
            >
              <div className="w-full max-w-[440px] rounded-2xl bg-[#0B1526]/86 backdrop-blur-xl border border-[#1E90FF]/40 shadow-[0_20px_50px_rgba(2,8,20,0.72)] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-sky-400/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
                    </span>
                    <span>Live Monitoring</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300 font-mono text-[11px]">
                    <span>Bengaluru (Sim)</span>
                    <span className="text-slate-500">•</span>
                    <span>{clockText}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#1E90FF]/15 border border-[#1E90FF]/35 text-[#00D4FF] text-[10px]">
                      Demo Data
                    </span>
                  </div>
                </div>

                <div className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                  <div className="sm:col-span-7 relative rounded-xl overflow-hidden border border-sky-400/20 bg-[#071121] min-h-[150px]">
                    <svg
                      viewBox="0 0 260 165"
                      className="w-full h-full block"
                      role="img"
                      aria-label="Simulated pipeline network mini-map"
                    >
                      <defs>
                        <pattern id="miniMapGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                          <path
                            d="M 22 0 L 0 0 0 22"
                            fill="none"
                            stroke="rgba(148,163,184,0.09)"
                            strokeWidth="0.8"
                          />
                        </pattern>
                      </defs>
                      <rect width="260" height="165" fill="#071324" />
                      <rect width="260" height="165" fill="url(#miniMapGrid)" />
                      <path
                        d="M0,40 L260,28 M0,108 L260,124 M75,0 L92,165 M175,0 L160,165"
                        stroke="rgba(148,163,184,0.14)"
                        strokeWidth="2"
                      />
                      <g stroke="#1E90FF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
                        <line x1="28" y1="34" x2="96" y2="50" />
                        <line x1="96" y1="50" x2="152" y2="38" />
                        <line x1="96" y1="50" x2="72" y2="106" />
                        <line x1="72" y1="106" x2="132" y2="128" />
                        <line x1="96" y1="50" x2="190" y2="90" stroke="#00D4FF" strokeWidth="2.5" />
                        <line x1="190" y1="90" x2="132" y2="128" />
                        <line x1="190" y1="90" x2="232" y2="58" />
                        <line x1="190" y1="90" x2="226" y2="135" />
                      </g>
                      {[
                        [28, 34],
                        [96, 50],
                        [152, 38],
                        [72, 106],
                        [132, 128],
                        [232, 58],
                        [226, 135],
                      ].map(([cx, cy], idx) => (
                        <g key={idx}>
                          <circle cx={cx} cy={cy} r="5.5" fill="rgba(0,212,255,0.18)" />
                          <circle cx={cx} cy={cy} r="3" fill="#00D4FF" />
                        </g>
                      ))}
                      <g transform="translate(190, 90)">
                        {!prefersReducedMotion && (
                          <motion.circle
                            cx="0"
                            cy="0"
                            r={13}
                            fill="rgba(255, 90, 95, 0.25)"
                            stroke="#FF5A5F"
                            strokeWidth="1.2"
                            initial={{ scale: 0.75, opacity: 0.85 }}
                            animate={{ scale: [0.75, 1.85], opacity: [0.85, 0] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                          />
                        )}
                        <circle cx="0" cy="0" r="13" fill="rgba(255, 90, 95, 0.22)" />
                        <circle cx="0" cy="0" r="8.5" fill="#FF5A5F" />
                        <path d="M0 -4 L3.5 3 L-3.5 3 Z" fill="#FFFFFF" />
                      </g>
                    </svg>
                    <span className="absolute bottom-1.5 left-2 text-[9px] font-mono text-slate-300 bg-[#0B1220]/80 px-1.5 py-0.5 rounded">
                      Simulated Grid
                    </span>
                  </div>

                  <div className="sm:col-span-5 flex flex-col justify-between gap-2">
                    <div className="rounded-xl bg-[#5E1622]/80 border border-[#FF5A5F]/45 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#FF5A5F] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-white leading-tight">Leak Detected</p>
                          <p className="text-[11px] text-rose-200/90 mt-0.5">{liveWard}</p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#0B1D36]/85 border border-sky-400/15 px-3 py-2">
                      <p className="text-[11px] text-slate-300">Priority Score</p>
                      <p className="mt-0.5 font-bold tracking-tight leading-none">
                        <span className="text-2xl text-[#FF5A5F] tabular-nums">{liveScore}</span>
                        <span className="text-sm text-slate-300 font-medium"> / 100</span>
                      </p>
                    </div>

                    <Link
                      href="/live-map"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-[#0B2A4A]/90 hover:bg-[#1E90FF]/35 border border-[#1E90FF]/45 hover:border-[#00D4FF] text-white text-xs font-semibold transition-all"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Underground Cutaway Badge (bottom-right above dock, does not block center pipe) */}
        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 w-full pb-3 flex justify-between items-end pointer-events-none">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B1220]/80 border border-[#00D4FF]/30 text-[11px] font-mono text-[#00D4FF]">
            <span className="w-2 h-2 rounded-full bg-[#00D4FF]" />
            Subsurface Cutaway • Municipal Water Main (Simulated)
          </div>
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B1220]/80 border border-[#FF5A5F]/40 text-[11px] font-mono text-[#FF5A5F]">
            <span className="w-2 h-2 rounded-full bg-[#FF5A5F]" />
            Active Leak Plume Detected
          </div>
        </div>
      </div>

      {/* =====================================================================
          NON-OVERLAPPING 4-FEATURE HIGHLIGHTS BAR (Seated cleanly BELOW the pipe!)
         ===================================================================== */}
      <div className="relative z-20 bg-[#0B1220] border-y border-[#1E90FF]/20 py-4 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto rounded-2xl bg-[#0E1A2F]/90 border border-[#1E90FF]/25 shadow-[0_10px_30px_rgba(2,8,20,0.55)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-sky-300/15">
            {FEATURE_STRIP_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="px-5 py-3.5 flex items-center gap-3.5 hover:bg-[#1E90FF]/5 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                  >
                    <Icon className={`w-5 h-5 ${item.iconColor}`} />
                  </div>
                  <div className="text-xs sm:text-sm leading-snug">
                    <p className="font-semibold text-white">{item.title}</p>
                    <p className="font-medium text-slate-300">{item.subtitle}</p>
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
