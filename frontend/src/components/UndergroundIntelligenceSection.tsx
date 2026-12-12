"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Warning } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { SectionReveal } from "@/components/ui/AquaMotion";

interface NetworkNode {
  id: string;
  code: string;
  ward: string;
  status: "normal" | "watch" | "critical";
  riskLabel: string;
  title: string;
  pressure: string;
  flow: string;
  x: number;
  y: number;
}

const NETWORK_NODES: NetworkNode[] = [
  {
    id: "N01",
    code: "W1_J01",
    ward: "Ward 1 · Malleswaram (DEMO)",
    status: "normal",
    riskLabel: "Normal",
    title: "Nominal Feeder Flow",
    pressure: "4.15 bar",
    flow: "64.2 L/s",
    x: 112,
    y: 124,
  },
  {
    id: "N02",
    code: "W2_J08",
    ward: "RR Nagar (DEMO / SIMULATED)",
    status: "critical",
    riskLabel: "High Risk",
    title: "Suspected Leak",
    pressure: "2.15 bar",
    flow: "27.9 L/s loss",
    x: 245,
    y: 95,
  },
  {
    id: "N03",
    code: "W3_J05",
    ward: "Ward 3 · Peenya Belt (DEMO)",
    status: "watch",
    riskLabel: "Elevated Watch",
    title: "Pressure Variance",
    pressure: "2.74 bar",
    flow: "31.0 L/s",
    x: 300,
    y: 158,
  },
];

export function UndergroundIntelligenceSection() {
  const { isAuthenticated } = useAuth();
  const [selectedId, setSelectedId] = useState<string>("N02");
  const prefersReducedMotion = useReducedMotion();
  const active = NETWORK_NODES.find((n) => n.id === selectedId) ?? NETWORK_NODES[1];

  const exploreHref = isAuthenticated
    ? "/live-map"
    : `/login?next=${encodeURIComponent("/live-map")}`;

  const nodeColor = (status: NetworkNode["status"]) =>
    status === "critical" ? "#FF5A5F" : status === "watch" ? "#F5A524" : "#22C55E";

  return (
    <section id="underground-intelligence" className="bg-[#F6F9FD] py-6 sm:py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionReveal>
          <div className="rounded-2xl bg-[#081F40] text-white overflow-hidden border border-[#193B6B] shadow-[0_20px_50px_rgba(8,31,64,0.24)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {/* Left Copy Column matching IMAGE 2 */}
              <div className="lg:col-span-5 p-7 sm:p-10 space-y-5">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
                    Infrastructure Intelligence
                  </span>
                  <span className="h-[1px] w-12 bg-white/25" aria-hidden="true" />
                </div>

                <h2 className="font-serif-display text-3xl sm:text-[2.15rem] font-bold leading-tight text-white">
                  A Smarter View of Your Water Network
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  Visualize your virtual pipeline network, monitor node-level
                  pressure and flow risks, and get instant suspected leak alerts
                  across sample wards.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={exploreHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1B75FF] hover:bg-[#3388FF] px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_20px_rgba(27,117,255,0.35)] transition-colors"
                  >
                    <span>Explore Network</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <span className="text-[11px] font-mono text-sky-300 bg-[#0D2B52] border border-[#38BDF8]/30 rounded-full px-3 py-1">
                    DEMO / SIMULATED
                  </span>
                </div>
              </div>

              {/* Right Interactive Glowing Pipeline Network Visual matching IMAGE 2 */}
              <div className="lg:col-span-7 relative min-h-[290px] sm:min-h-[320px] bg-[#061831] border-t lg:border-t-0 lg:border-l border-white/10 p-5 sm:p-6 flex flex-col justify-between">
                <svg
                  viewBox="0 0 430 220"
                  className="w-full h-56 sm:h-64 block"
                  role="img"
                  aria-label="Simulated virtual water pipeline network showing normal, watch, and critical suspected leak nodes"
                >
                  <defs>
                    <pattern id="net-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                      <path
                        d="M 28 0 L 0 0 0 28"
                        fill="none"
                        stroke="#1E90FF"
                        strokeOpacity="0.14"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect x="0" y="0" width="430" height="220" fill="url(#net-grid)" rx="10" />

                  {/* Simulated Urban Pipe Grid */}
                  <g stroke="#1D6FE8" strokeOpacity="0.55" strokeWidth="2.2" fill="none">
                    <path d="M40 50 L145 36 L265 44 L385 32" />
                    <path d="M32 118 L112 124 L245 95 L380 105" />
                    <path d="M55 182 L172 174 L300 158 L392 178" />
                    <path d="M145 36 L112 124 L172 174" />
                    <path d="M265 44 L245 95 L300 158" />
                    <path d="M385 32 L380 105 L392 178" />
                  </g>

                  {/* Highlighted Leak Trunk */}
                  <path
                    d="M112 124 L245 95"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                    fill="none"
                  />

                  {/* Supporting Junction Dots */}
                  {[
                    [40, 50],
                    [145, 36],
                    [265, 44],
                    [385, 32],
                    [172, 174],
                    [380, 105],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#38BDF8" fillOpacity="0.7" />
                  ))}

                  {/* Clickable Risk Nodes */}
                  {NETWORK_NODES.map((node, idx) => {
                    const selected = node.id === active.id;
                    const color = nodeColor(node.status);
                    return (
                      <g
                        key={node.id}
                        onClick={() => setSelectedId(node.id)}
                        className="cursor-pointer"
                      >
                        {!prefersReducedMotion && (
                          <motion.circle
                            cx={node.x}
                            cy={node.y}
                            r={10}
                            fill="none"
                            stroke={color}
                            strokeWidth={node.status === "critical" ? 1.8 : 1.2}
                            style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                            initial={{ scale: 0.9, opacity: 0.65 }}
                            animate={{
                              scale: [0.9, selected ? 2.5 : 2.0],
                              opacity: [0.65, 0],
                            }}
                            transition={{
                              duration: node.status === "critical" ? 1.8 : 2.6,
                              repeat: Infinity,
                              delay: idx * 0.45,
                              ease: "easeOut",
                            }}
                          />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={selected ? 22 : 14}
                          fill={color}
                          fillOpacity={selected ? 0.28 : 0.18}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="7"
                          fill={color}
                          stroke="#FFFFFF"
                          strokeWidth={selected ? 2 : 1.2}
                        />
                        {node.status === "critical" && (
                          <g transform={`translate(${node.x - 10}, ${node.y - 30})`}>
                            <polygon points="10,0 20,17 0,17" fill="#FF5A5F" stroke="#FFFFFF" strokeWidth="1" />
                            <text x="10" y="14" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                              !
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Floating Suspected Leak Alert Card & Legend matching IMAGE 2 */}
                <div className="sm:absolute sm:top-5 sm:right-5 rounded-xl bg-[#0A2245]/95 backdrop-blur-md border border-white/15 p-3.5 w-full sm:w-56 shadow-xl space-y-2.5 mt-3 sm:mt-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: nodeColor(active.status) }}
                      />
                      {active.title}
                    </span>
                    <Warning className="w-4 h-4 text-[#FF5A5F]" weight="fill" />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: `${nodeColor(active.status)}26`,
                        color: nodeColor(active.status),
                      }}
                    >
                      {active.riskLabel}
                    </span>
                    <span className="text-[11px] font-mono text-slate-300">
                      {active.pressure} · {active.flow}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300">
                    Ward: <span className="text-white font-medium">{active.ward}</span>
                  </p>
                </div>

                {/* Status Legend Card */}
                <div className="sm:absolute sm:bottom-5 sm:right-5 rounded-xl bg-[#0A2245]/90 backdrop-blur-md border border-white/15 px-3.5 py-2.5 flex sm:flex-col gap-3 sm:gap-1 text-[11px] text-slate-200 mt-2 sm:mt-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId("N01")}
                    className="inline-flex items-center gap-1.5 hover:text-white text-left"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                    <span>Normal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId("N03")}
                    className="inline-flex items-center gap-1.5 hover:text-white text-left"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#F5A524]" />
                    <span>Watch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId("N02")}
                    className="inline-flex items-center gap-1.5 hover:text-white text-left"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#FF5A5F]" />
                    <span>Critical</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
