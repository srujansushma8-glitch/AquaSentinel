"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Broadcast,
  Drop,
  Layout,
  MapPin,
  Pulse,
  Warning,
} from "@phosphor-icons/react";
import { DASHBOARD_ROUTE, fetchPipelineDemoPayload } from "@/lib/config";
import { SectionReveal } from "@/components/ui/AquaMotion";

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
    ward_id: "WARD 2",
    target_id: "W2_J08",
    priority_score: 87.2,
    estimated_loss_lps: 27.9,
  },
  {
    rank: 2,
    incident_id: "INC-W3_J03-002",
    ward_id: "WARD 3",
    target_id: "W3_J03",
    priority_score: 66.9,
    estimated_loss_lps: 41.1,
  },
  {
    rank: 3,
    incident_id: "INC-W1_J02-001",
    ward_id: "WARD 1",
    target_id: "W1_J02",
    priority_score: 61.2,
    estimated_loss_lps: 20.5,
  },
];

export function DashboardPreviewSection() {
  const [queue, setQueue] = useState<PreviewIncident[]>(FALLBACK_QUEUE);
  const [nodeCount, setNodeCount] = useState(45);
  const [totalLossLps, setTotalLossLps] = useState(89.5);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void fetchPipelineDemoPayload<{
      prioritization?: { ranked_incidents?: PreviewIncident[] };
      metadata?: { node_count?: number };
    }>(controller.signal).then((data) => {
      if (!active || !data?.prioritization?.ranked_incidents) return;
      const ranked: PreviewIncident[] =
        data.prioritization.ranked_incidents.slice(0, 3);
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
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <section id="dashboard-preview" className="py-24 bg-[#0B1220]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12">
        <SectionReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-[680px] space-y-3">
            <div className="inline-flex items-center gap-2 caption-3 font-mono uppercase tracking-widest text-[#00D4FF]">
              <Layout className="w-4 h-4" weight="duotone" />
              <span>Operations Command Preview</span>
            </div>
            <h2 className="heading-3 text-white">
              A unified spatial and telemetry console for municipal engineers
            </h2>
          </div>

          <Link
            href={DASHBOARD_ROUTE}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-4 py-3 button-sm text-white motion-aqua-hover shrink-0 self-start lg:self-auto"
          >
            <span>Explore dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </SectionReveal>

        <SectionReveal>
          <div className="rounded-2xl bg-[#13213A] border border-[#1E90FF]/35 p-6 space-y-6">
            {/* Top Status Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                <span className="caption-3 font-mono text-white">
                  Operations Preview · DEMO / SIMULATED
                </span>
              </div>
              <span className="caption-4 font-mono text-[#00D4FF]">
                SQLite WAL Ready · Seed 42
              </span>
            </div>

            {/* 4 Key Summary Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 space-y-1">
                <span className="caption-4 text-slate-400 flex items-center gap-1.5">
                  <Warning className="w-4 h-4 text-[#FF5A5F]" weight="fill" />
                  Active Suspected Leaks
                </span>
                <p className="heading-5 font-mono text-white tabular-nums">
                  {queue.length} Incidents
                </p>
              </div>
              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 space-y-1">
                <span className="caption-4 text-slate-400 flex items-center gap-1.5">
                  <Broadcast className="w-4 h-4 text-[#00D4FF]" />
                  Monitored Virtual Nodes
                </span>
                <p className="heading-5 font-mono text-white tabular-nums">
                  {nodeCount} Nodes
                </p>
              </div>
              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 space-y-1">
                <span className="caption-4 text-slate-400 flex items-center gap-1.5">
                  <Drop className="w-4 h-4 text-[#1E90FF]" weight="duotone" />
                  Estimated Water Loss
                </span>
                <p className="heading-5 font-mono text-white tabular-nums">
                  {totalLossLps} L/s
                </p>
              </div>
              <div className="rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 space-y-1">
                <span className="caption-4 text-slate-400 flex items-center gap-1.5">
                  <Pulse className="w-4 h-4 text-[#22C55E]" />
                  Sensor Health Score
                </span>
                <p className="heading-5 font-mono text-[#22C55E] tabular-nums">
                  96.4% Online
                </p>
              </div>
            </div>

            {/* Map Snapshot & Live Queue Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-xl bg-[#09101D] border border-[#1E90FF]/25 p-4 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <span className="caption-3 font-mono text-[#00D4FF]">
                    DEMO / SIMULATED · Spatial Topology
                  </span>
                  <Link
                    href="/live-map"
                    className="caption-3 text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Open GIS Map</span>
                  </Link>
                </div>

                <svg viewBox="0 0 420 180" className="w-full h-44" aria-hidden="true">
                  <path
                    d="M36 92 L120 44 L235 58 L372 34 M120 44 L172 138 L298 124 L372 34 M36 92 L172 138 M235 58 L298 124"
                    stroke="#1E90FF"
                    strokeWidth="2.5"
                    strokeOpacity="0.6"
                    fill="none"
                  />
                  {[
                    [36, 92, "#22C55E"],
                    [120, 44, "#00D4FF"],
                    [172, 138, "#00D4FF"],
                    [298, 124, "#F5A524"],
                    [372, 34, "#22C55E"],
                  ].map(([cx, cy, color], idx) => (
                    <circle
                      key={idx}
                      cx={Number(cx)}
                      cy={Number(cy)}
                      r="6"
                      fill={String(color)}
                    />
                  ))}
                  <circle cx="235" cy="58" r="14" fill="#FF5A5F" fillOpacity="0.25" />
                  <circle cx="235" cy="58" r="7" fill="#FF5A5F" />
                </svg>
              </div>

              <div className="lg:col-span-6 rounded-xl bg-[#0F1A2E] border border-[#1E90FF]/25 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="caption-3 font-mono text-white">
                    Live Equity Priority Queue
                  </span>
                  <Link
                    href="/repairs"
                    className="caption-3 text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
                  >
                    <span>Repair Queue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="space-y-2">
                  {queue.map((item) => (
                    <div
                      key={item.incident_id}
                      className="rounded-lg bg-[#13213A] border border-[#1E90FF]/20 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="title-4 font-mono text-white">
                          Rank #{item.rank} · {item.target_id}
                        </p>
                        <p className="caption-5 text-slate-400">
                          {item.ward_id.replace("_", " ")} · DEMO / SIMULATED
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="title-4 font-mono text-[#00D4FF] block tabular-nums">
                          {Math.round(item.priority_score)} / 100
                        </span>
                        <span className="caption-5 font-mono text-slate-400 tabular-nums">
                          {item.estimated_loss_lps.toFixed(1)} L/s loss
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
