"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, Gauge, Radio, Waves } from "lucide-react";

interface PipeSensorNode {
  id: string;
  label: string;
  ward: string;
  x: number;
  flowLps: string;
  pressureBar: string;
  residual: string;
  status: "healthy" | "leak" | "warning";
  detail: string;
}

const PIPE_NODES: PipeSensorNode[] = [
  {
    id: "N-01",
    label: "Upstream Trunk Intake",
    ward: "Ward 1 (Simulated)",
    x: 135,
    flowLps: "64.2 L/s",
    pressureBar: "4.15 bar",
    residual: "+0.04 bar",
    status: "healthy",
    detail: "Baseline pressure & flow match expected diurnal WNTR demand envelope.",
  },
  {
    id: "N-02",
    label: "Sector Control Valve V-02",
    ward: "Ward 2 (Simulated)",
    x: 345,
    flowLps: "58.9 L/s",
    pressureBar: "3.68 bar",
    residual: "-0.12 bar",
    status: "healthy",
    detail: "Elevated upstream flow feeding downstream branch; no local mass-balance deficit.",
  },
  {
    id: "N-03",
    label: "Hospital Feeder Joint",
    ward: "Ward 2 (Simulated)",
    x: 560,
    flowLps: "27.9 L/s loss",
    pressureBar: "2.15 bar",
    residual: "-1.19 m / +27.9 L/s",
    status: "leak",
    detail: "Sustained pressure depression + unmetered outflow across 70 simulated intervals. Serves 1 Hospital & 2 Schools (Demo data).",
  },
  {
    id: "N-04",
    label: "Downstream Distribution Loop",
    ward: "Ward 3 (Simulated)",
    x: 785,
    flowLps: "31.0 L/s",
    pressureBar: "2.74 bar",
    residual: "-0.38 bar",
    status: "warning",
    detail: "Downstream pressure attenuation corroborates upstream Ward 2 feeder leak.",
  },
];

export function UndergroundIntelligenceSection() {
  const [selectedId, setSelectedId] = useState<string>("N-03");
  const prefersReducedMotion = useReducedMotion();
  const active = PIPE_NODES.find((n) => n.id === selectedId) ?? PIPE_NODES[2];

  return (
    <section
      id="underground-intelligence"
      className="py-24 sm:py-28 bg-gradient-to-b from-[#0B1220] via-[#0B2A4A]/30 to-[#0B1220] relative overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12"
        >
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
              <Waves className="w-4 h-4" />
              Underground Pipeline Intelligence
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tracking-tight leading-tight">
              Seeing beneath the street to catch{" "}
              <span className="text-[#1E90FF]">hidden sub-surface failures</span>
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F1D34] border border-[#1E90FF]/35 text-xs font-mono text-[#00D4FF] self-start lg:self-auto">
            Demo data / Simulated ward • Interactive Cross-Section
          </span>
        </motion.div>

        {/* Large Interactive Subterranean Cross-Section Diagram */}
        <div className="rounded-3xl bg-[#0B1526] border border-[#1E90FF]/35 shadow-[0_24px_64px_rgba(2,8,20,0.75)] overflow-hidden">
          <div className="relative">
            <svg
              viewBox="0 0 920 430"
              className="w-full h-auto block"
              role="img"
              aria-label="Interactive underground municipal water pipeline cutaway showing road surface, soil strata, virtual nodes, and leak detection"
            >
              <defs>
                <linearGradient id="skyLayer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0E203C" />
                  <stop offset="100%" stopColor="#163258" />
                </linearGradient>
                <linearGradient id="soilLayer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2B1E17" />
                  <stop offset="45%" stopColor="#211611" />
                  <stop offset="100%" stopColor="#130D0A" />
                </linearGradient>
                <linearGradient id="bluePipeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="35%" stopColor="#1D4ED8" />
                  <stop offset="75%" stopColor="#1E3A8A" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                <linearGradient id="waterFlowCore" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.15" />
                  <stop offset="50%" stopColor="#00D4FF" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#1E90FF" stopOpacity="0.15" />
                </linearGradient>
              </defs>

              {/* LAYER 1: Surface Sky & Urban Road */}
              <rect x="0" y="0" width="920" height="118" fill="url(#skyLayer)" />
              {/* Distant Silhouette Buildings & Trees */}
              <g fill="#0B182E" opacity="0.85">
                <rect x="30" y="34" width="54" height="60" rx="2" />
                <rect x="96" y="48" width="42" height="46" rx="2" />
                <rect x="755" y="28" width="66" height="66" rx="2" />
                <rect x="832" y="46" width="52" height="48" rx="2" />
              </g>
              {/* Asphalt Road Surface */}
              <rect x="0" y="92" width="920" height="32" fill="#1E293B" />
              <line x1="0" y1="108" x2="920" y2="108" stroke="#94A3B8" strokeWidth="2" strokeDasharray="24 18" opacity="0.6" />
              {/* Road Manhole Cover above N-03 */}
              <ellipse cx="560" cy="107" rx="34" ry="7" fill="#334155" stroke="#64748B" strokeWidth="1.8" />
              <text x="24" y="80" fill="#94A3B8" fontSize="11" fontFamily="monospace">
                LAYER 1 · ROAD SURFACE &amp; MANHOLE ACCESS
              </text>

              {/* LAYER 2: Excavated Soil Strata */}
              <rect x="0" y="124" width="920" height="306" fill="url(#soilLayer)" />
              {/* Gravel / Earth Texture Dots */}
              <g fill="#5C4033" opacity="0.45">
                {[48, 120, 195, 275, 360, 440, 510, 625, 705, 810, 880].map((gx, i) => (
                  <g key={gx}>
                    <circle cx={gx} cy={148 + (i % 3) * 14} r="3.5" />
                    <circle cx={gx + 28} cy={175 + (i % 4) * 10} r="2.2" />
                    <circle cx={gx - 12} cy={355 + (i % 3) * 16} r="3" />
                  </g>
                ))}
              </g>
              <text x="24" y="152" fill="#CBD5E1" fontSize="11" fontFamily="monospace" opacity="0.8">
                LAYER 2 · SUBSURFACE EXCAVATED SOIL &amp; BEDDING
              </text>

              {/* Monitoring Signal Link (Surface Manhole -> Pipe N-03) */}
              <line
                x1="560"
                y1="112"
                x2="560"
                y2="246"
                stroke="#00D4FF"
                strokeWidth="2.5"
                strokeDasharray="6 6"
              />
              {!prefersReducedMotion && (
                <motion.circle
                  cx="560"
                  r="4"
                  fill="#00D4FF"
                  initial={{ cy: 115, opacity: 0.9 }}
                  animate={{ cy: [115, 244], opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                />
              )}

              {/* LAYER 3: Large Municipal Blue Water Pipe */}
              <rect x="0" y="246" width="920" height="58" fill="url(#bluePipeGrad)" />
              <line x1="0" y1="252" x2="920" y2="252" stroke="#93C5FD" strokeWidth="1.5" opacity="0.45" />
              {/* Flowing Water Stream Inside Pipe */}
              <motion.line
                x1="0"
                y1="275"
                x2="920"
                y2="275"
                stroke="url(#waterFlowCore)"
                strokeWidth="12"
                strokeDasharray="48 28"
                animate={prefersReducedMotion ? undefined : { strokeDashoffset: [152, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
              />
              {/* Bolted Pipe Flange Joints */}
              {[230, 455, 675].map((fx) => (
                <g key={fx}>
                  <rect x={fx - 8} y="238" width="16" height="74" rx="3" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.2" />
                  <circle cx={fx} cy="246" r="2" fill="#CBD5E1" />
                  <circle cx={fx} cy="264" r="2" fill="#CBD5E1" />
                  <circle cx={fx} cy="284" r="2" fill="#CBD5E1" />
                  <circle cx={fx} cy="303" r="2" fill="#CBD5E1" />
                </g>
              ))}
              <text x="24" y="330" fill="#67E8F9" fontSize="11" fontFamily="monospace">
                LAYER 3 · MUNICIPAL WATER PIPELINE (450mm SIMULATED TRUNK)
              </text>

              {/* Water Escaping from Damaged Section at N-03 (x = 560) */}
              <g>
                {/* Fracture notch */}
                <path d="M552,304 L559,292 L568,304 Z" fill="#071324" stroke="#FF5A5F" strokeWidth="1.5" />
                {/* Escaping Water Spray Plumes */}
                <motion.path
                  d="M557,304 Q545,342 532,378"
                  fill="none"
                  stroke="#67E8F9"
                  strokeWidth="3"
                  strokeDasharray="10 8"
                  animate={prefersReducedMotion ? undefined : { strokeDashoffset: [36, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                />
                <motion.path
                  d="M560,304 Q560,348 561,384"
                  fill="none"
                  stroke="#E0F7FF"
                  strokeWidth="3.5"
                  strokeDasharray="12 7"
                  animate={prefersReducedMotion ? undefined : { strokeDashoffset: [38, 0] }}
                  transition={{ duration: 0.75, repeat: Infinity, ease: "linear" }}
                />
                <motion.path
                  d="M563,304 Q576,342 588,378"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  strokeDasharray="9 8"
                  animate={prefersReducedMotion ? undefined : { strokeDashoffset: [34, 0] }}
                  transition={{ duration: 0.85, repeat: Infinity, ease: "linear" }}
                />
                {/* Saturated Wet Soil Puddle */}
                <ellipse cx="560" cy="390" rx="88" ry="16" fill="#0EA5E9" opacity="0.22" />
                <ellipse cx="560" cy="390" rx="58" ry="10" fill="#38BDF8" opacity="0.32" />
                <text x="615" y="366" fill="#FF5A5F" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  SUSPECTED LEAK PLUME
                </text>
              </g>

              {/* Clickable Virtual Monitoring Nodes */}
              {PIPE_NODES.map((node) => {
                const isSelected = node.id === active.id;
                const col =
                  node.status === "leak"
                    ? "#FF5A5F"
                    : node.status === "warning"
                      ? "#F5A524"
                      : "#00D4FF";
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    {node.status === "leak" && !prefersReducedMotion && (
                      <motion.circle
                        cx={node.x}
                        cy={275}
                        r={16}
                        fill="none"
                        stroke="#FF5A5F"
                        strokeWidth="2"
                        initial={{ scale: 0.8, opacity: 0.9 }}
                        animate={{ scale: [0.8, 1.8], opacity: [0.9, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={275}
                        r={20}
                        fill="rgba(0, 212, 255, 0.16)"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={275}
                      r={10}
                      fill="#0B1220"
                      stroke={col}
                      strokeWidth="3"
                    />
                    <rect
                      x={node.x - 24}
                      y={212}
                      width="48"
                      height="20"
                      rx="6"
                      fill="#0B1220"
                      stroke={col}
                      strokeWidth="1"
                    />
                    <text
                      x={node.x}
                      y={226}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Telemetry Readout Strip Below Cross-Section */}
          <div className="p-6 sm:p-8 bg-[#0E1A2E] border-t border-[#1E90FF]/25 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#1E90FF]/20 text-[#00D4FF]">
                  {active.id}
                </span>
                <span className="text-xs font-mono text-slate-400">{active.ward}</span>
                {active.status === "leak" ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FF5A5F]/15 text-[#FF5A5F] border border-[#FF5A5F]/40">
                    <AlertTriangle className="w-3 h-3" /> Suspected Leak
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/35">
                    <CheckCircle2 className="w-3 h-3" /> Monitored Node
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white">{active.label}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{active.detail}</p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Waves className="w-3.5 h-3.5 text-[#00D4FF]" />
                  <span>Simulated Flow</span>
                </div>
                <p className="text-xl font-bold font-mono text-white">{active.flowLps}</p>
              </div>
              <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Gauge className="w-3.5 h-3.5 text-[#1E90FF]" />
                  <span>Simulated Pressure</span>
                </div>
                <p className="text-xl font-bold font-mono text-white">{active.pressureBar}</p>
              </div>
              <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                    <Radio className="w-3.5 h-3.5 text-[#FF5A5F]" />
                    <span>Residual Delta</span>
                  </div>
                  <p className="text-base font-bold font-mono text-[#00D4FF]">{active.residual}</p>
                </div>
                <Link
                  href="/sensors"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E90FF] hover:text-[#00D4FF]"
                >
                  Inspect All Sensors <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
