"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { FALLBACK_BENGALURU_NETWORK } from "@/lib/bengaluru-demo-network";
import { SectionReveal } from "@/components/ui/AquaMotion";
import type { PublicNetworkPreviewResponse } from "@/types/api";

const LandingBengaluruMap = dynamic(() => import("./LandingBengaluruMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full space-y-3">
      <div
        className="w-full h-[340px] sm:h-[380px] md:h-[520px] rounded-xl border border-[#1E4B85]/60 bg-[#0A2245] animate-pulse flex items-center justify-center"
        aria-label="Loading Bengaluru GIS pipeline map"
      >
        <span className="text-xs font-mono text-sky-300">
          Loading Bengaluru GIS Map…
        </span>
      </div>
      <div className="h-4 w-2/3 rounded bg-[#0D2B52] animate-pulse" />
    </div>
  ),
});

export function UndergroundIntelligenceSection() {
  const { isAuthenticated } = useAuth();
  const [network, setNetwork] = useState<PublicNetworkPreviewResponse>(
    FALLBACK_BENGALURU_NETWORK
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    FALLBACK_BENGALURU_NETWORK.default_selected_node_id ?? "node-201"
  );
  const hasUserSelectedRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;

    void apiClient
      .getPublicNetworkPreview()
      .then((live) => {
        if (!active || !live?.nodes?.length) return;
        setNetwork(live);
        if (!hasUserSelectedRef.current && live.default_selected_node_id) {
          setSelectedNodeId(live.default_selected_node_id);
        }
      })
      .catch(() => {
        // Keep deterministic simulated Bengaluru snapshot when backend is offline
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSelectNode = (nodeId: string) => {
    hasUserSelectedRef.current = true;
    setSelectedNodeId(nodeId);
  };

  const exploreHref = isAuthenticated
    ? "/live-map"
    : `/login?next=${encodeURIComponent("/live-map")}`;

  return (
    <section id="underground-intelligence" className="bg-[#F6F9FD] py-6 sm:py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionReveal>
          <div className="rounded-2xl bg-[#081F40] text-white overflow-hidden border border-[#193B6B] shadow-[0_20px_50px_rgba(8,31,64,0.24)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Left Copy Column */}
              <div className="lg:col-span-4 p-7 sm:p-9 flex flex-col justify-center space-y-5">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
                    Infrastructure Intelligence
                  </span>
                  <span className="h-[1px] w-12 bg-white/25" aria-hidden="true" />
                </div>

                <h2 className="font-serif-display text-3xl sm:text-[2rem] xl:text-[2.15rem] font-bold leading-tight text-white">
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

              {/* Right Real Interactive Bengaluru GIS Map */}
              <div className="lg:col-span-8 relative bg-[#061831] border-t lg:border-t-0 lg:border-l border-white/10 p-3.5 sm:p-5">
                <LandingBengaluruMap
                  nodes={network.nodes}
                  edges={network.edges}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={handleSelectNode}
                  dataSource={network.data_source}
                />
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
