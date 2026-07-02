"use client";
import { useState } from "react";
import Link from "next/link";
import type { Hotspot } from "@/lib/hotspots";
import { CATEGORY_MAP } from "@/lib/categories";

interface Props {
  hotspots: Hotspot[];
}

const SEV_STYLE: Record<string, { dot: string; badge: string; label: string }> = {
  high:   { dot: "bg-red-500",    badge: "bg-red-100 text-red-700 border-red-200",    label: "High" },
  medium: { dot: "bg-amber-400",  badge: "bg-amber-100 text-amber-700 border-amber-200", label: "Medium" },
  low:    { dot: "bg-green-500",  badge: "bg-green-100 text-green-700 border-green-200", label: "Low" },
};

const CLUSTER_COLORS = [
  "bg-blue-500", "bg-violet-500", "bg-pink-500",
  "bg-orange-500", "bg-teal-500", "bg-cyan-500",
];

function CategoryIcon({ category }: { category: string }) {
  const def = CATEGORY_MAP[category as keyof typeof CATEGORY_MAP];
  return <span className="text-base">{def?.icon ?? "📋"}</span>;
}

function ClusterRow({ hotspot, index }: { hotspot: Hotspot; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEV_STYLE[hotspot.highestSeverity] ?? SEV_STYLE.low;
  const def = CATEGORY_MAP[hotspot.dominantCategory as keyof typeof CATEGORY_MAP];
  const color = CLUSTER_COLORS[index % CLUSTER_COLORS.length];

  const catCounts: Record<string, number> = {};
  for (const r of hotspot.reports) {
    catCounts[r.category] = (catCounts[r.category] ?? 0) + 1;
  }

  return (
    <div className={`rounded-xl border overflow-hidden transition-all ${
      hotspot.highestSeverity === "high"
        ? "border-red-200 bg-red-50/40"
        : hotspot.highestSeverity === "medium"
        ? "border-amber-200 bg-amber-50/30"
        : "border-gray-200 bg-white"
    }`}>
      {/* Cluster summary row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.02] transition-colors"
      >
        {/* Cluster index pill */}
        <div className={`w-6 h-6 rounded-full ${color} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
          {index + 1}
        </div>

        {/* Count badge */}
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-extrabold shrink-0 ${color} bg-opacity-10`}
          style={{ color: "inherit" }}
        >
          <span className="text-gray-900">{hotspot.reports.length}</span>
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <CategoryIcon category={hotspot.dominantCategory} />
            <span className="text-sm font-semibold text-gray-900">
              {def?.label ?? hotspot.dominantCategory}
            </span>
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${sev.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sev.dot}`} />
              {sev.label}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 truncate">
            Near {hotspot.nearestAddress}
          </p>
        </div>

        {/* Stats */}
        <div className="shrink-0 text-right hidden sm:block">
          <p className="text-xs font-semibold text-gray-700">{hotspot.reports.length} reports</p>
          <p className="text-[10px] text-gray-400">~{hotspot.spreadMeters}m radius</p>
        </div>

        {/* Chevron */}
        <svg
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
          strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Expanded: category breakdown + individual reports */}
      {expanded && (
        <div className="border-t border-gray-100 px-4 py-3 space-y-3 bg-white/60">

          {/* Category breakdown */}
          {Object.keys(catCounts).length > 1 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(catCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, n]) => {
                  const d = CATEGORY_MAP[cat as keyof typeof CATEGORY_MAP];
                  return (
                    <span key={cat} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                      {d?.icon} {d?.label ?? cat} <span className="text-gray-400">×{n}</span>
                    </span>
                  );
                })}
            </div>
          )}

          {/* Report list */}
          <div className="space-y-1.5">
            {hotspot.reports.map((r) => {
              const rd = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
              const rs = SEV_STYLE[r.severity] ?? SEV_STYLE.low;
              return (
                <Link
                  key={r.id}
                  href={`/admin/report/${r.referenceNumber}`}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white border border-gray-100 hover:border-blue-200 hover:bg-blue-50/40 transition-colors group"
                >
                  <span className="text-sm shrink-0">{rd?.icon ?? "📋"}</span>
                  <div className="flex-1 min-w-0">
                    <span className="font-mono text-xs text-gray-500 mr-2">{r.referenceNumber}</span>
                    <span className="text-xs text-gray-700 truncate">{r.address}</span>
                  </div>
                  <span className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${rs.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${rs.dot}`} />
                    {rs.label}
                  </span>
                  <svg className="w-3.5 h-3.5 text-gray-300 group-hover:text-blue-500 shrink-0 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </Link>
              );
            })}
          </div>

          <p className="text-[10px] text-gray-400">
            Centroid: {hotspot.center.lat.toFixed(4)}, {hotspot.center.lng.toFixed(4)} · spread ≤{hotspot.spreadMeters}m
          </p>
        </div>
      )}
    </div>
  );
}

export function HotspotAlert({ hotspots }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (hotspots.length === 0 || dismissed) return null;

  const highCount = hotspots.filter((h) => h.highestSeverity === "high").length;
  const totalReports = hotspots.reduce((s, h) => s + h.reports.length, 0);

  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-orange-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-orange-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-orange-900 text-sm">
              {hotspots.length} hotspot cluster{hotspots.length !== 1 ? "s" : ""} detected
            </p>
            <p className="text-xs text-orange-700 mt-0.5">
              {totalReports} open reports clustered within 500m of each other
              {highCount > 0 && <span className="ml-1 font-semibold text-red-600">· {highCount} high-severity</span>}
            </p>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="shrink-0 p-1.5 rounded-lg text-orange-400 hover:text-orange-700 hover:bg-orange-100 transition-colors"
          aria-label="Dismiss"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Cluster list */}
      <div className="p-4 space-y-2">
        {hotspots.map((h, i) => (
          <ClusterRow key={h.id} hotspot={h} index={i} />
        ))}
      </div>

      <div className="px-5 py-3 border-t border-orange-100 bg-orange-50/80">
        <p className="text-[11px] text-orange-600">
          Clusters are groups of ≥3 open reports within 500m of each other. They may share a common root cause — consider assigning a single team to investigate.
        </p>
      </div>
    </div>
  );
}
