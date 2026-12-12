"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Droplets,
  LayoutDashboard,
  MapPin,
  Radio,
} from "lucide-react";
import { API_BASE_URL, DASHBOARD_ROUTE } from "@/lib/config";

interface PreviewIncident {
  rank: number;
  incident_id: string;
  ward_id: string;
  target_id: string;
  priority_score: number;
  estimated_loss_lps: number;
}

const FALLBACK_QUEUE: PreviewIncident[] = [
  {
    rank: 1,
    incident_id: "INC-W2_J08-003",
    ward_id: "WARD_2",
    target_id: "W2_J08",
    priority_score: 87.2,
    estimated_loss_lps: 27.9,
  },
  {
    rank: 2,
    incident_id: "INC-W3_J03-002",
    ward_id: "WARD_3",
    target_id: "W3_J03",
    priority_score: 66.9,
    estimated_loss_lps: 41.1,
  },
  {
    rank: 3,
    incident_id: "INC-W1_J02-001",
    ward_id: "WARD_1",
    target_id: "W1_J02",
    priority_score: 61.2,
    estimated_loss_lps: 20.5,
  },
];

export function DashboardPreviewSection() {
  const [queue, setQueue] = useState<PreviewIncident[]>(FALLBACK_QUEUE);
  const [nodeCount, setNodeCount] = useState(45);
  const [totalLossLps, setTotalLossLps] = useState(89.4);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/pipeline/demo?seed=42&node_count=45`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.prioritization?.ranked_incidents) return;
        const ranked: PreviewIncident[] = data.prioritization.ranked_incidents.slice(0, 3);
        if (ranked.length > 0) {
          setQueue(ranked);
          setTotalLossLps(
            Number(
              ranked
                .reduce((acc, item) => acc + (item.estimated_loss_lps || 0), 0)
                .toFixed(1)
            )
          );
        }
        if (data?.metadata?.node_count) setNodeCount(data.metadata.node_count);
      })
      .catch(() => {
        // Keep deterministic fallback values gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section id="dashboard-preview" className="py-24 sm:py-28 bg-[#0B1220] relative">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#00D4FF] mb-3">
              <LayoutDashboard className="w-4 h-4" />
              Operations Command Preview
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              A unified GIS &amp; telemetry console{" "}
              <span className="text-[#1E90FF]">built for fast triage</span>
            </h2>
          </div>

          <Link
            href={DASHBOARD_ROUTE}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#1E90FF] to-[#00A8FF] hover:from-[#339CFF] hover:to-[#00D4FF] text-white font-semibold text-sm shadow-[0_0_24px_rgba(30,144,255,0.45)] transition-all self-start lg:self-auto"
          >
            <span>Explore Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* Framed Dark GIS Dashboard Window */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl bg-[#0D1628] border border-[#1E90FF]/35 shadow-[0_28px_72px_rgba(2,8,20,0.85)] overflow-hidden"
        >
          {/* Window Chrome */}
          <div className="px-5 py-3 bg-[#09101E] border-b border-sky-400/15 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A5F]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5A524]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="ml-2 font-mono text-slate-300">
                AquaSentinel Command Center • Demo data / Simulated ward
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#00D4FF]">
              <span>Google Maps + SQLite WAL</span>
              <span className="text-[#22C55E]">● Sync Ready</span>
            </div>
          </div>

          {/* 4 Top KPI Tiles */}
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-sky-400/10">
            <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#FF5A5F]" />
                Active Suspected Leaks
              </span>
              <p className="mt-1.5 text-2xl font-bold font-mono text-white">
                {queue.length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-[#00D4FF]" />
                Monitored Virtual Nodes
              </span>
              <p className="mt-1.5 text-2xl font-bold font-mono text-white">
                {nodeCount}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-[#1E90FF]" />
                Water-Loss Estimate
              </span>
              <p className="mt-1.5 text-2xl font-bold font-mono text-white">
                {totalLossLps} <span className="text-sm text-slate-400">L/s</span>
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#22C55E]" />
                Sensor Fleet Health
              </span>
              <p className="mt-1.5 text-2xl font-bold font-mono text-[#22C55E]">
                94.8%
              </p>
            </div>
          </div>

          {/* GIS Map Canvas + Right Insights Sidebar (Inspired by clean GIS analytics layout) */}
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Dark GIS Network Map Preview */}
            <div className="lg:col-span-7 rounded-2xl bg-[#070E1A] border border-sky-400/20 p-4 flex flex-col justify-between min-h-[280px]">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-semibold text-white inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#00D4FF]" />
                  Simulated 3-Ward Pipeline Topology
                </span>
                <Link href="/live-map" className="text-[#00D4FF] hover:underline font-mono text-[11px]">
                  Open Full Live Map →
                </Link>
              </div>

              <svg viewBox="0 0 540 220" className="w-full h-auto rounded-xl bg-[#060C16]">
                <defs>
                  <pattern id="dashPrevGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(56,189,248,0.06)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="540" height="220" fill="url(#dashPrevGrid)" />
                {/* Ward Boxes */}
                <rect x="28" y="20" width="150" height="82" rx="8" fill="rgba(30,144,255,0.06)" stroke="#1E90FF" strokeDasharray="4 4" strokeOpacity="0.4" />
                <rect x="198" y="45" width="168" height="104" rx="8" fill="rgba(255,90,95,0.08)" stroke="#FF5A5F" strokeDasharray="4 4" strokeOpacity="0.6" />
                <rect x="382" y="102" width="132" height="92" rx="8" fill="rgba(0,212,255,0.06)" stroke="#00D4FF" strokeDasharray="4 4" strokeOpacity="0.4" />
                {/* Pipes */}
                <g stroke="#1E90FF" strokeWidth="2.4" opacity="0.85">
                  <line x1="65" y1="58" x2="145" y2="68" />
                  <line x1="145" y1="68" x2="275" y2="95" stroke="#FF5A5F" strokeDasharray="6 4" strokeWidth="3" />
                  <line x1="275" y1="95" x2="340" y2="122" />
                  <line x1="340" y1="122" x2="448" y2="148" stroke="#F5A524" strokeDasharray="6 4" />
                  <line x1="145" y1="68" x2="232" y2="132" />
                  <line x1="232" y1="132" x2="448" y2="148" />
                </g>
                {/* Nodes */}
                {[
                  { x: 65, y: 58, col: "#00D4FF", label: "RES" },
                  { x: 145, y: 68, col: "#F5A524", label: "W1_J02" },
                  { x: 275, y: 95, col: "#FF5A5F", label: "W2_J08 (Hospital)" },
                  { x: 232, y: 132, col: "#22C55E", label: "W2_J11" },
                  { x: 340, y: 122, col: "#22C55E", label: "W3_J01" },
                  { x: 448, y: 148, col: "#F5A524", label: "W3_J03" },
                ].map((pt) => (
                  <g key={pt.label}>
                    <circle cx={pt.x} cy={pt.y} r="6" fill={pt.col} stroke="#0B1220" strokeWidth="2" />
                    <text x={pt.x} y={pt.y + 18} textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Right Network Insights: Priority Queue + Sensor Health */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">Priority Queue (Simulated)</h3>
                  <Link href="/impact" className="text-[11px] font-mono text-[#00D4FF] hover:underline">
                    Breakdown →
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {queue.map((item) => (
                    <div
                      key={item.incident_id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#0F1D34]/80 border border-sky-400/10 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          #{item.rank} · {item.target_id} ({item.ward_id})
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          Est. Loss: {item.estimated_loss_lps} L/s
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold px-2.5 py-1 rounded-lg ${
                          item.rank === 1
                            ? "bg-[#FF5A5F]/20 text-[#FF5A5F]"
                            : "bg-[#1E90FF]/15 text-[#00D4FF]"
                        }`}
                      >
                        {item.priority_score.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0B1220] border border-sky-400/15 p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-white">Sensor Health by Ward</h3>
                {[
                  { ward: "Ward 1 (North Civic)", pct: 96, col: "#22C55E" },
                  { ward: "Ward 2 (Hospital Corridor)", pct: 93, col: "#00D4FF" },
                  { ward: "Ward 3 (South Industrial)", pct: 95, col: "#1E90FF" },
                ].map((bar) => (
                  <div key={bar.ward} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>{bar.ward}</span>
                      <span className="font-mono">{bar.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0F1D34] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${bar.pct}%`, backgroundColor: bar.col }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
