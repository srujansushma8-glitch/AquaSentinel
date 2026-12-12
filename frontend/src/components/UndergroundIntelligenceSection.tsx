"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Broadcast,
  CheckCircle,
  Gauge,
  Warning,
  Waves,
} from "@phosphor-icons/react";
import { AQUA_EASE, SectionReveal } from "@/components/ui/AquaMotion";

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
    id: "N01",
    label: "Upstream Trunk Intake",
    ward: "Ward 1 · Simulated",
    x: 135,
    flowLps: "64.2 L/s",
    pressureBar: "4.15 bar",
    residual: "+0.04 bar",
    status: "healthy",
    detail:
      "Baseline pressure and inflow align closely with the expected diurnal hydraulic envelope.",
  },
  {
    id: "N02",
    label: "Sector Control Valve V02",
    ward: "Ward 2 · Simulated",
    x: 345,
    flowLps: "58.9 L/s",
    pressureBar: "3.68 bar",
    residual: "-0.12 bar",
    status: "healthy",
    detail:
      "Elevated trunk flow feeding the eastern distribution branch without local mass deficit.",
  },
  {
    id: "N03",
    label: "Hospital Feeder Joint",
    ward: "Ward 2 · Simulated",
    x: 560,
    flowLps: "27.9 L/s loss",
    pressureBar: "2.15 bar",
    residual: "-1.19 m / +27.9 L/s",
    status: "leak",
    detail:
      "Sustained pressure depression and unmetered outflow across 70 simulated intervals beside 1 Hospital and 2 Schools.",
  },
  {
    id: "N04",
    label: "Downstream Distribution Loop",
    ward: "Ward 3 · Simulated",
    x: 785,
    flowLps: "31.0 L/s",
    pressureBar: "2.74 bar",
    residual: "-0.38 bar",
    status: "warning",
    detail:
      "Downstream pressure drop corroborates the upstream feeder leak in Ward 2.",
  },
];

export function UndergroundIntelligenceSection() {
  const [selectedId, setSelectedId] = useState<string>("N03");
  const prefersReducedMotion = useReducedMotion();
  const active = PIPE_NODES.find((n) => n.id === selectedId) ?? PIPE_NODES[2];

  return (
    <section id="underground-intelligence" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-[680px] space-y-3">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Waves className="w-4 h-4" weight="duotone" />
              <span>Underground Pipeline Intelligence</span>
            </div>
            <h2 className="heading-3 text-white">
              Seeing beneath city streets to catch buried failures early
            </h2>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-[#13213A] border border-[#1E90FF]/35 px-4 py-2 caption-3 font-mono text-[#00D4FF] self-start lg:self-auto">
            Demo data / Simulated ward · Interactive Cutaway
          </span>
        </SectionReveal>

        <SectionReveal>
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/35 p-4 sm:p-6 space-y-6">
            {/* Large Crisp Subterranean SVG Cross Section */}
            <div className="rounded-xl overflow-hidden border border-[#1E90FF]/25 bg-[#09101D]">
              <svg
                viewBox="0 0 920 400"
                className="w-full h-auto block"
                role="img"
                aria-label="Interactive subterranean pipeline cross section showing street pavement, soil layers, flanged pipe, leak spray, and virtual telemetry nodes"
              >
                {/* Layer 1: Urban Atmosphere & Road */}
                <rect x="0" y="0" width="920" height="128" fill="#0E203C" />
                <rect x="48" y="42" width="44" height="86" fill="#132A4B" rx="4" />
                <rect x="108" y="26" width="58" height="102" fill="#173258" rx="4" />
                <rect x="748" y="34" width="66" height="94" fill="#152E52" rx="4" />
                <rect x="832" y="54" width="48" height="74" fill="#122746" rx="4" />

                {/* Road Asphalt & Markings */}
                <rect x="0" y="128" width="920" height="36" fill="#1E293B" />
                <line
                  x1="0"
                  y1="146"
                  x2="920"
                  y2="146"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeDasharray="24 18"
                />

                {/* Street Manhole Cover Above Leak */}
                <ellipse cx="560" cy="146" rx="34" ry="8" fill="#475569" stroke="#00D4FF" strokeWidth="1.5" />

                {/* Layer 2: Excavated Soil Strata */}
                <rect x="0" y="164" width="920" height="58" fill="#2D2018" />
                <rect x="0" y="222" width="920" height="178" fill="#1D140F" />
                <circle cx="190" cy="196" r="4" fill="#4B372B" />
                <circle cx="420" cy="208" r="5" fill="#4B372B" />
                <circle cx="670" cy="192" r="4" fill="#4B372B" />

                {/* Vertical Sensor Telemetry Link from Manhole to Node N03 */}
                <line
                  x1="560"
                  y1="154"
                  x2="560"
                  y2="292"
                  stroke="#00D4FF"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                />

                {/* Layer 3: Large Blue Industrial Flanged Water Pipe */}
                <rect x="0" y="294" width="920" height="56" fill="#155E9E" />
                <rect x="0" y="298" width="920" height="14" fill="#3B93E8" fillOpacity="0.45" />
                <rect x="0" y="336" width="920" height="12" fill="#0D3C68" fillOpacity="0.6" />

                {/* Pipe Flanges & Connectors */}
                {[135, 345, 560, 785].map((fx) => (
                  <g key={fx}>
                    <rect x={fx - 10} y="286" width="20" height="72" rx="3" fill="#0F4678" stroke="#38BDF8" strokeWidth="1.5" />
                  </g>
                ))}

                {/* Flowing Water Inside Pipe */}
                <line
                  x1="12"
                  y1="322"
                  x2="908"
                  y2="322"
                  stroke="#00D4FF"
                  strokeWidth="4"
                  strokeDasharray="24 18"
                  className={prefersReducedMotion ? "" : "animate-water-flow"}
                />

                {/* Wet Soil + Escaping Water Spray at N03 */}
                <ellipse cx="560" cy="364" rx="74" ry="18" fill="#1E90FF" fillOpacity="0.28" />
                <motion.path
                  d="M554,344 L540,378 M560,348 L560,384 M566,344 L580,378"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  strokeLinecap="round"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: [0.35, 1, 0.35], y: [0, 4, 0] }
                  }
                  transition={{ duration: 1.4, repeat: Infinity, ease: AQUA_EASE }}
                />

                {/* Clickable Virtual Nodes */}
                {PIPE_NODES.map((node) => {
                  const selected = node.id === active.id;
                  const fill =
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
                      <circle
                        cx={node.x}
                        cy={272}
                        r={selected ? 20 : 14}
                        fill={fill}
                        fillOpacity="0.22"
                      />
                      <circle
                        cx={node.x}
                        cy={272}
                        r={9}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={selected ? 2.5 : 1.5}
                      />
                      <text
                        x={node.x}
                        y={246}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontFamily="var(--font-mono), monospace"
                        fontWeight="600"
                      >
                        {node.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Interactive Node Selector & Diagnostics Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {PIPE_NODES.map((node) => {
                  const isActive = node.id === active.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className={`rounded-xl p-3 text-left border motion-aqua-hover ${
                        isActive
                          ? "bg-[#172845] border-[#00D4FF]"
                          : "bg-[#0F1A2E] border-[#1E90FF]/25 hover:border-[#1E90FF]/55"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="caption-3 font-mono text-[#00D4FF]">
                          {node.id}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            node.status === "leak"
                              ? "bg-[#FF5A5F]"
                              : node.status === "warning"
                                ? "bg-[#F5A524]"
                                : "bg-[#22C55E]"
                          }`}
                        />
                      </div>
                      <p className="title-4 text-white mt-1">{node.label}</p>
                      <p className="caption-5 text-slate-400 mt-1">{node.ward}</p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      {active.status === "leak" ? (
                        <Warning className="w-5 h-5 text-[#FF5A5F]" weight="fill" />
                      ) : active.status === "warning" ? (
                        <Broadcast className="w-5 h-5 text-[#F5A524]" weight="duotone" />
                      ) : (
                        <CheckCircle className="w-5 h-5 text-[#22C55E]" weight="duotone" />
                      )}
                      <h3 className="heading-6 text-white">
                        {active.id} · {active.label}
                      </h3>
                    </div>
                    <p className="caption-2 text-slate-400 mt-1">{active.ward}</p>
                  </div>

                  <Link
                    href="/sensors"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#13213A] hover:bg-[#172845] border border-[#1E90FF]/35 px-3 py-2 button-xsm text-[#00D4FF]"
                  >
                    <Gauge className="w-4 h-4" />
                    <span>Inspect live telemetry</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <p className="body-6 text-slate-200">{active.detail}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-[#13213A] border border-[#1E90FF]/20 p-3">
                    <span className="caption-5 text-slate-400 block">
                      Flow Reading
                    </span>
                    <span className="title-3 font-mono text-white tabular-nums">
                      {active.flowLps}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#13213A] border border-[#1E90FF]/20 p-3">
                    <span className="caption-5 text-slate-400 block">
                      Line Pressure
                    </span>
                    <span className="title-3 font-mono text-[#00D4FF] tabular-nums">
                      {active.pressureBar}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#13213A] border border-[#1E90FF]/20 p-3">
                    <span className="caption-5 text-slate-400 block">
                      Residual Delta
                    </span>
                    <span className="title-3 font-mono text-[#FF5A5F] tabular-nums">
                      {active.residual}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
