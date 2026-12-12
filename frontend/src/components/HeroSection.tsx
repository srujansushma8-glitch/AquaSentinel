"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Droplets,
  HeartHandshake,
  WifiOff,
  Wrench,
} from "lucide-react";
import { DASHBOARD_ROUTE } from "@/lib/config";

const HERO_HIGHLIGHTS = [
  {
    title: "Real-Time Leak Detection",
    subtitle: "Hydraulic residual analysis",
    icon: Activity,
  },
  {
    title: "Equity-Based Prioritization",
    subtitle: "Hospitals, schools & population",
    icon: HeartHandshake,
  },
  {
    title: "Offline-First Monitoring",
    subtitle: "Resilient edge-ready telemetry",
    icon: WifiOff,
  },
  {
    title: "Smart Repair Recommendations",
    subtitle: "Valve isolation & dispatch guidance",
    icon: Wrench,
  },
];

const DROPLETS = [
  { left: "14%", delay: "0s", duration: "4.2s" },
  { left: "29%", delay: "1.3s", duration: "5.0s" },
  { left: "48%", delay: "0.7s", duration: "4.6s" },
  { left: "67%", delay: "2.1s", duration: "4.8s" },
  { left: "83%", delay: "0.9s", duration: "4.3s" },
];

export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.2]);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-abyss pt-24 pb-10"
    >
      {/* Parallax City Skyline & Water Reflection Backdrop */}
      <motion.div
        style={{ y: bgY, scale: bgScale }}
        className="absolute inset-0 z-0 pointer-events-none"
      >
        <img
          src="/images/hero-skyline-water.jpg"
          alt="Twilight city skyline reflected across deep-navy water"
          className="w-full h-full object-cover object-center opacity-75"
        />
        {/* Layered Deep Navy Gradients for High Contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-abyss/80 via-navy/55 to-abyss" />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss/85 via-abyss/45 to-abyss/75" />
      </motion.div>

      {/* Moving Caustic Reflections & Ambient Glow */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 z-[1] pointer-events-none overflow-hidden">
        <div className="absolute -left-24 bottom-8 w-[34rem] h-56 rounded-full bg-aqua-500/10 blur-3xl animate-caustic-drift" />
        <div
          className="absolute right-0 bottom-16 w-[30rem] h-48 rounded-full bg-sky-400/10 blur-3xl animate-caustic-drift"
          style={{ animationDelay: "-5s" }}
        />

        {/* Animated Flowing Water Ribbons (SVG) */}
        <svg
          viewBox="0 0 1440 280"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-56 opacity-55"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="flowGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0" />
              <stop offset="45%" stopColor="#22D3EE" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="flowGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="55%" stopColor="#A5F3FC" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </linearGradient>
          </defs>

          <motion.path
            d="M0,150 C260,105 480,195 760,145 C1040,95 1240,175 1440,130"
            fill="none"
            stroke="url(#flowGrad1)"
            strokeWidth="2.2"
            strokeDasharray="120 120"
            animate={{ strokeDashoffset: [240, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          />
          <motion.path
            d="M0,190 C310,225 540,140 840,185 C1110,225 1290,155 1440,190"
            fill="none"
            stroke="url(#flowGrad2)"
            strokeWidth="1.6"
            strokeDasharray="90 150"
            animate={{ strokeDashoffset: [0, 240] }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          />
          <motion.path
            d="M0,225 C360,195 660,255 980,210 C1200,180 1340,230 1440,215"
            fill="none"
            stroke="url(#flowGrad1)"
            strokeWidth="1.2"
            strokeDasharray="60 180"
            animate={{ strokeDashoffset: [240, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          />
        </svg>

        {/* Subtle Water Ripples */}
        <div className="absolute bottom-24 left-[18%] w-24 h-8 rounded-full border border-aqua-300/35 animate-ripple-expand" />
        <div
          className="absolute bottom-16 right-[22%] w-28 h-9 rounded-full border border-sky-300/30 animate-ripple-expand"
          style={{ animationDelay: "1.7s" }}
        />

        {/* Falling Droplets / Specular Highlights */}
        {DROPLETS.map((drop, i) => (
          <span
            key={i}
            style={{
              left: drop.left,
              animationDelay: drop.delay,
              animationDuration: drop.duration,
            }}
            className="absolute bottom-28 w-1 h-3 rounded-full bg-gradient-to-b from-aqua-200/80 to-transparent animate-droplet-fall"
          />
        ))}
      </div>

      {/* Foreground Content */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 w-full flex-1 flex flex-col justify-center py-10 sm:py-14"
      >
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel-subtle text-aqua-300 text-xs font-mono tracking-wider uppercase mb-6"
          >
            <Droplets className="w-3.5 h-3.5 text-aqua-400" />
            AquaSentinel • Urban Water Intelligence Platform
          </motion.div>

          {/* Animated Staggered Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.06] text-white mb-6">
            {["Predict.", "Prioritize.", "Protect."].map((word, idx) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  delay: 0.12 + idx * 0.14,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`inline-block mr-3 sm:mr-4 ${
                  idx === 1
                    ? "text-transparent bg-clip-text bg-gradient-to-r from-aqua-300 via-cyan-300 to-sky-400"
                    : ""
                }`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.52 }}
            className="text-base sm:text-xl text-slate-200/90 leading-relaxed max-w-2xl mb-9"
          >
            An intelligent water infrastructure platform that detects leaks,
            prioritizes repairs based on human impact, and helps keep water
            supply reliable.
          </motion.p>

          {/* Primary Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.66 }}
            className="flex flex-wrap items-center gap-4"
          >
            <Link
              href={DASHBOARD_ROUTE}
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-aqua-500 to-sky-400 hover:from-aqua-400 hover:to-sky-300 text-abyss font-bold text-sm sm:text-base shadow-xl shadow-aqua-500/25 transition-all"
            >
              See It in Action
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <a
              href="#about"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full glass-panel hover:border-aqua-400/50 text-slate-100 font-semibold text-sm sm:text-base transition-all"
            >
              Learn More
              <ChevronDown className="w-4 h-4 text-aqua-300" />
            </a>
          </motion.div>
        </div>
      </motion.div>

      {/* Feature Highlights Strip */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.8 }}
        className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 w-full"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {HERO_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="glass-panel rounded-2xl px-4 py-3.5 flex items-center gap-3.5 hover:border-aqua-400/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-aqua-500/10 border border-aqua-400/25 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-aqua-300" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white leading-snug">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
