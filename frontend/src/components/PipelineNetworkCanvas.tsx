"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Building2, GraduationCap, AlertTriangle, CheckCircle2, Sliders } from "lucide-react";

interface NetworkPoint {
  id: string;
  label: string;
  ward: string;
  x: number;
  y: number;
  status: "confirmed" | "suspected" | "filtered" | "healthy";
  pressure: string;
  residual: string;
  people: string;
  facilities: string;
  priorityScore?: number;
}

const NETWORK_POINTS: NetworkPoint[] = [
  {
    id: "RES",
    label: "Primary Reservoir",
    ward: "Source",
    x: 70,
    y: 165,
    status: "healthy",
    pressure: "61.8 m",
    residual: "0.0 m",
    people: "Supply Root",
    facilities: "Main Pumping Head",
  },
  {
    id: "W1_J04",
    label: "Ward 1 Main Valve Node",
    ward: "Ward 1 • North Civic",
    x: 205,
    y: 88,
    status: "filtered",
    pressure: "36.1 m",
    residual: "-2.1 m",
    people: "2,900 residents",
    facilities: "Valve V_W1_MAIN throttled (filtered)",
  },
  {
    id: "W1_J09",
    label: "Ward 1 East Loop",
    ward: "Ward 1 • North Civic",
    x: 345,
    y: 78,
    status: "healthy",
    pressure: "39.4 m",
    residual: "+0.1 m",
    people: "2,400 residents",
    facilities: "1 Primary School",
  },
  {
    id: "W2_J08",
    label: "Ward 2 Hospital Trunk",
    ward: "Ward 2 • Central Corridor",
    x: 265,
    y: 175,
    status: "confirmed",
    pressure: "27.8 m",
    residual: "-5.1 m",
    people: "4,850 residents",
    facilities: "1 Hospital, 2 Schools",
    priorityScore: 86.4,
  },
  {
    id: "W2_J12",
    label: "Ward 2 South Junction",
    ward: "Ward 2 • Central Corridor",
    x: 420,
    y: 170,
    status: "healthy",
    pressure: "34.2 m",
    residual: "-0.3 m",
    people: "3,100 residents",
    facilities: "Transit Hub",
  },
  {
    id: "W3_J06",
    label: "Ward 3 Industrial Tie",
    ward: "Ward 3 • South Belt",
    x: 225,
    y: 255,
    status: "suspected",
    pressure: "33.5 m",
    residual: "-1.9 m",
    people: "1,950 residents",
    facilities: "Commercial Block",
    priorityScore: 54.2,
  },
  {
    id: "W3_J11",
    label: "Ward 3 Residential End",
    ward: "Ward 3 • South Belt",
    x: 395,
    y: 252,
    status: "healthy",
    pressure: "36.9 m",
    residual: "+0.2 m",
    people: "2,600 residents",
    facilities: "1 Community Clinic",
  },
];

const PIPES: [string, string, boolean][] = [
  ["RES", "W1_J04", false],
  ["RES", "W2_J08", true],
  ["RES", "W3_J06", false],
  ["W1_J04", "W1_J09", false],
  ["W2_J08", "W2_J12", true],
  ["W3_J06", "W3_J11", false],
  ["W1_J04", "W2_J08", false],
  ["W2_J08", "W3_J06", false],
  ["W1_J09", "W2_J12", false],
  ["W2_J12", "W3_J11", false],
];

const POINT_MAP = Object.fromEntries(NETWORK_POINTS.map((p) => [p.id, p]));

const STATUS_META = {
  confirmed: {
    color: "#F43F5E",
    badge: "Confirmed Leak",
    bg: "bg-rose-500/15 border-rose-400/35 text-rose-300",
  },
  suspected: {
    color: "#F59E0B",
    badge: "Suspected Leak",
    bg: "bg-amber-500/15 border-amber-400/35 text-amber-300",
  },
  filtered: {
    color: "#38BDF8",
    badge: "Valve Op Filtered",
    bg: "bg-sky-500/15 border-sky-400/35 text-sky-300",
  },
  healthy: {
    color: "#10B981",
    badge: "Normal Telemetry",
    bg: "bg-emerald-500/15 border-emerald-400/35 text-emerald-300",
  },
};

export function PipelineNetworkCanvas() {
  const [selectedId, setSelectedId] = useState<string>("W2_J08");
  const active = POINT_MAP[selectedId] || POINT_MAP["W2_J08"];
  const meta = STATUS_META[active.status];

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-aqua-300">
            Interactive 3-Ward Virtual Network
          </p>
          <p className="text-sm text-slate-300">
            Click any pipeline node to inspect live residual &amp; equity telemetry
          </p>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-navy border border-sky-400/20 text-slate-300">
          Synthetic Twin • 45-Node Ready
        </span>
      </div>

      {/* Animated SVG Pipeline Topology */}
      <div className="relative rounded-2xl bg-abyss/80 border border-sky-400/15 overflow-hidden">
        <svg
          viewBox="0 0 490 320"
          className="w-full h-auto"
          role="img"
          aria-label="Animated virtual water distribution network across 3 wards"
        >
          <defs>
            <pattern
              id="gridPattern"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="rgba(56,189,248,0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="490" height="320" fill="url(#gridPattern)" />

          {/* Ward Zone Labels */}
          <text x="200" y="34" fill="#64748B" fontSize="10" fontFamily="monospace">
            WARD 1 • NORTH CIVIC
          </text>
          <text x="200" y="138" fill="#64748B" fontSize="10" fontFamily="monospace">
            WARD 2 • HOSPITAL CORRIDOR
          </text>
          <text x="200" y="298" fill="#64748B" fontSize="10" fontFamily="monospace">
            WARD 3 • SOUTH BELT
          </text>

          {/* Base Pipes + Animated Water Flow Stream */}
          {PIPES.map(([fromId, toId, isIncidentPipe], idx) => {
            const a = POINT_MAP[fromId];
            const b = POINT_MAP[toId];
            return (
              <g key={`${fromId}-${toId}`}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isIncidentPipe ? "rgba(244,63,94,0.35)" : "rgba(56,189,248,0.22)"}
                  strokeWidth={isIncidentPipe ? 5 : 3.5}
                  strokeLinecap="round"
                />
                <motion.line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isIncidentPipe ? "#FB7185" : "#22D3EE"}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray="8 14"
                  animate={{ strokeDashoffset: [44, 0] }}
                  transition={{
                    duration: isIncidentPipe ? 1.4 : 2.6 + (idx % 3) * 0.4,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />
              </g>
            );
          })}

          {/* Pipeline Nodes */}
          {NETWORK_POINTS.map((pt) => {
            const isSelected = pt.id === active.id;
            const nodeColor = STATUS_META[pt.status].color;
            return (
              <g
                key={pt.id}
                onClick={() => setSelectedId(pt.id)}
                className="cursor-pointer"
              >
                {(pt.status === "confirmed" || pt.status === "suspected") && (
                  <motion.circle
                    cx={pt.x}
                    cy={pt.y}
                    r={12}
                    fill="none"
                    stroke={nodeColor}
                    strokeWidth={1.6}
                    initial={{ scale: 0.8, opacity: 0.85 }}
                    animate={{ scale: [0.8, 1.85], opacity: [0.85, 0] }}
                    transition={{
                      duration: pt.status === "confirmed" ? 1.8 : 2.6,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                )}
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    fill="rgba(34, 211, 238, 0.14)"
                    stroke="#67E8F9"
                    strokeWidth={1.5}
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.id === "RES" ? 9 : 7}
                  fill="#071324"
                  stroke={nodeColor}
                  strokeWidth={2.5}
                />
                <text
                  x={pt.x}
                  y={pt.y + 21}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  {pt.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Telemetry Readout */}
      <div className="mt-4 rounded-2xl bg-navy/90 border border-sky-400/15 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-sm font-bold text-white">{active.label}</p>
            <p className="text-xs text-slate-400">{active.ward}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${meta.bg}`}
          >
            {active.status === "confirmed" || active.status === "suspected" ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : active.status === "filtered" ? (
              <Sliders className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            {meta.badge}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-abyss/60 p-2.5 border border-sky-400/10">
            <span className="text-slate-400 block">Pressure</span>
            <span className="font-mono text-sm font-semibold text-white">
              {active.pressure}
            </span>
          </div>
          <div className="rounded-xl bg-abyss/60 p-2.5 border border-sky-400/10">
            <span className="text-slate-400 block">Residual</span>
            <span className="font-mono text-sm font-semibold text-aqua-300">
              {active.residual}
            </span>
          </div>
          <div className="rounded-xl bg-abyss/60 p-2.5 border border-sky-400/10">
            <span className="text-slate-400 block">Population</span>
            <span className="font-semibold text-slate-100">{active.people}</span>
          </div>
          <div className="rounded-xl bg-abyss/60 p-2.5 border border-sky-400/10">
            <span className="text-slate-400 block">Critical Impact</span>
            <span className="font-semibold text-slate-100 inline-flex items-center gap-1">
              {active.facilities.includes("Hospital") && (
                <Building2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              )}
              {active.facilities.includes("School") && (
                <GraduationCap className="w-3.5 h-3.5 text-aqua-300 shrink-0" />
              )}
              <span className="truncate">{active.facilities}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
