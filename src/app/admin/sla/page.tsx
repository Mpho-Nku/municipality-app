import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSlaResult, formatHoursLeft, SLA_HOURS, SLA_STYLE } from "@/lib/sla";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/categories";
import { APP_CONFIG } from "@/lib/config";

export const dynamic = "force-dynamic";

// ─── helpers ────────────────────────────────────────────────────────────────

function SeverityDot({ severity }: { severity: string }) {
  const cls = severity === "high" ? "bg-red-500" : severity === "medium" ? "bg-amber-400" : "bg-gray-300";
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${cls}`} />;
}

function pct(n: number, d: number) {
  return d === 0 ? null : Math.round((n / d) * 100);
}

function metRateBadge(rate: number | null) {
  if (rate === null) return <span className="text-gray-400 text-xs">—</span>;
  const cls = rate >= 80 ? "text-green-700 bg-green-50" : rate >= 60 ? "text-amber-700 bg-amber-50" : "text-red-700 bg-red-50";
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cls}`}>{rate}%</span>;
}

// ─── data ──────────────────────────────────────────────────────────────────

export default async function SlaMonitoringPage() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3_600_000);

  const [openReports, recentResolvedUpdates] = await Promise.all([
    prisma.report.findMany({
      where: { status: { notIn: ["resolved", "closed"] } },
      select: {
        id: true, referenceNumber: true, category: true, severity: true,
        status: true, createdAt: true, address: true, routedTo: true, assignedAt: true,
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    }),
    // StatusUpdate rows where status = resolved, last 30 days
    prisma.statusUpdate.findMany({
      where: { status: "resolved", createdAt: { gte: thirtyDaysAgo } },
      select: {
        createdAt: true,
        report: { select: { category: true, createdAt: true, referenceNumber: true } },
      },
    }),
  ]);

  // ── Annotate open reports with SLA data ──
  type AnnotatedReport = typeof openReports[number] & {
    slaHours: number;
    hoursLeft: number;
    pct: number;
    slaStatus: "on_track" | "at_risk" | "breached";
    deadline: Date;
  };

  const annotated: AnnotatedReport[] = openReports.map((r) => {
    const sla = getSlaResult(r.category, r.createdAt);
    return {
      ...r,
      slaHours: sla.slaHours,
      hoursLeft: sla.hoursLeft,
      pct: sla.pct,
      slaStatus: sla.status as "on_track" | "at_risk" | "breached",
      deadline: sla.deadline,
    };
  });

  const breached  = annotated.filter((r) => r.slaStatus === "breached").sort((a, b) => a.hoursLeft - b.hoursLeft);
  const atRisk    = annotated.filter((r) => r.slaStatus === "at_risk").sort((a, b) => a.hoursLeft - b.hoursLeft);
  const onTrack   = annotated.filter((r) => r.slaStatus === "on_track");

  // ── 30-day met/missed per category ──
  type CatMetrics = { met: number; missed: number };
  const catMet: Record<string, CatMetrics> = {};
  let totalMet = 0, totalMissed = 0;

  for (const su of recentResolvedUpdates) {
    const cat = su.report.category;
    if (!catMet[cat]) catMet[cat] = { met: 0, missed: 0 };
    const sla = getSlaResult(cat, su.report.createdAt, su.createdAt);
    if (sla.status === "met") { catMet[cat].met++; totalMet++; }
    else                       { catMet[cat].missed++; totalMissed++; }
  }

  const totalResolved = totalMet + totalMissed;
  const overallMetRate = pct(totalMet, totalResolved);

  // ── Per-category open breakdown ──
  type CatRow = {
    id: string; label: string; icon: string; department: string;
    slaHours: number; open: number; breached: number; atRisk: number; onTrack: number;
    met: number; missed: number;
  };

  const catRows: CatRow[] = CATEGORIES.map((c) => {
    const reps = annotated.filter((r) => r.category === c.id);
    const m = catMet[c.id] ?? { met: 0, missed: 0 };
    return {
      id: c.id, label: c.label, icon: c.icon, department: c.department,
      slaHours: SLA_HOURS[c.id] ?? 168,
      open:     reps.length,
      breached: reps.filter((r) => r.slaStatus === "breached").length,
      atRisk:   reps.filter((r) => r.slaStatus === "at_risk").length,
      onTrack:  reps.filter((r) => r.slaStatus === "on_track").length,
      met: m.met, missed: m.missed,
    };
  }).filter((r) => r.open > 0 || r.met + r.missed > 0)
    .sort((a, b) => b.breached - a.breached || b.atRisk - a.atRisk);

  function formatSlaWindow(h: number) {
    if (h < 24) return `${h}h`;
    if (h % 24 === 0) return `${h / 24}d`;
    return `${(h / 24).toFixed(1)}d`;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">SLA Monitoring</h1>
            <p className="text-xs text-gray-500 mt-0.5">{APP_CONFIG.municipalityName} · Live status</p>
          </div>
          <Link href="/admin" className="text-sm text-blue-600 hover:underline font-medium shrink-0">← Dashboard</Link>
        </div>
      </div>

      <div className="px-4 md:px-6 py-6 max-w-[1200px] space-y-6">

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Breached */}
          <div className={`bg-white rounded-2xl border p-4 ${breached.length > 0 ? "border-red-200 bg-red-50/30" : "border-gray-100"}`}>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Breached</p>
            <p className={`text-3xl font-bold ${breached.length > 0 ? "text-red-600" : "text-gray-300"}`}>{breached.length}</p>
            <p className="text-xs text-gray-500 mt-1">open reports past deadline</p>
          </div>

          {/* At Risk */}
          <div className={`bg-white rounded-2xl border p-4 ${atRisk.length > 0 ? "border-amber-200 bg-amber-50/30" : "border-gray-100"}`}>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">At Risk</p>
            <p className={`text-3xl font-bold ${atRisk.length > 0 ? "text-amber-600" : "text-gray-300"}`}>{atRisk.length}</p>
            <p className="text-xs text-gray-500 mt-1">≥70% of window elapsed</p>
          </div>

          {/* On Track */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">On Track</p>
            <p className="text-3xl font-bold text-green-600">{onTrack.length}</p>
            <p className="text-xs text-gray-500 mt-1">within SLA window</p>
          </div>

          {/* 30d Met Rate */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">30d Met Rate</p>
            <p className={`text-3xl font-bold ${overallMetRate === null ? "text-gray-300" : overallMetRate >= 80 ? "text-green-600" : overallMetRate >= 60 ? "text-amber-600" : "text-red-600"}`}>
              {overallMetRate !== null ? `${overallMetRate}%` : "—"}
            </p>
            <p className="text-xs text-gray-500 mt-1">{totalMet} met · {totalMissed} missed</p>
          </div>
        </div>

        {/* Breached reports */}
        {breached.length > 0 && (
          <div className="bg-white rounded-2xl border border-red-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-red-100 bg-red-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 animate-pulse" />
              <h2 className="text-sm font-semibold text-red-800">Breached SLA — {breached.length} report{breached.length !== 1 ? "s" : ""}</h2>
              <span className="text-xs text-red-500 ml-auto">Sorted by worst overdue first</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-gray-50">
              {breached.map((r) => {
                const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                return (
                  <div key={r.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs text-gray-400">{r.referenceNumber}</span>
                      <span className="text-xs font-bold text-red-600">{formatHoursLeft(r.hoursLeft)} over</span>
                    </div>
                    <p className="text-sm font-medium text-gray-800">{cat?.icon} {cat?.label ?? r.category}</p>
                    <p className="text-xs text-gray-500 truncate">{r.address}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1.5">
                        <SeverityDot severity={r.severity} />
                        <span className="text-xs text-gray-500 capitalize">{r.severity}</span>
                        {r.assignedTo && (
                          <span className="text-xs text-gray-400 ml-1">· {r.assignedTo.name ?? r.assignedTo.email}</span>
                        )}
                        {!r.assignedTo && (
                          <span className="text-xs text-amber-600 ml-1">· Unassigned</span>
                        )}
                      </div>
                      <Link href={`/admin/report/${r.referenceNumber}`} className="text-xs text-blue-600 font-semibold hover:underline">View →</Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-red-50 border-b border-red-100">
                  <tr>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Reference</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Category</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Address</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Severity</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">SLA window</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Overdue</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Assigned to</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-50">
                  {breached.map((r) => {
                    const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                    return (
                      <tr key={r.id} className="hover:bg-red-50/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.referenceNumber}</td>
                        <td className="px-4 py-3 text-gray-800">{cat?.icon} {cat?.label ?? r.category}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">{r.address}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <SeverityDot severity={r.severity} />
                            <span className="capitalize text-xs text-gray-600">{r.severity}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{formatSlaWindow(r.slaHours)}</td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-bold text-red-600">{formatHoursLeft(r.hoursLeft)}</span>
                          <span className="text-xs text-red-400 ml-1">over</span>
                        </td>
                        <td className="px-4 py-3">
                          {r.assignedTo
                            ? <span className="text-xs text-gray-600">{r.assignedTo.name ?? r.assignedTo.email}</span>
                            : <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">Unassigned</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/report/${r.referenceNumber}`} className="text-xs text-blue-600 hover:underline font-medium">View →</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* At-risk reports */}
        {atRisk.length > 0 && (
          <div className="bg-white rounded-2xl border border-amber-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-amber-100 bg-amber-50/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <h2 className="text-sm font-semibold text-amber-800">At Risk — {atRisk.length} report{atRisk.length !== 1 ? "s" : ""}</h2>
              <span className="text-xs text-amber-500 ml-auto">Sorted by least time remaining</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-gray-50">
              {atRisk.map((r) => {
                const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                return (
                  <div key={r.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs text-gray-400">{r.referenceNumber}</span>
                      <span className="text-xs font-bold text-amber-600">{formatHoursLeft(r.hoursLeft)} left</span>
                    </div>
                    <p className="text-sm font-medium text-gray-800">{cat?.icon} {cat?.label ?? r.category}</p>
                    <p className="text-xs text-gray-500 truncate">{r.address}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-100 rounded-full h-1">
                          <div className="h-1 rounded-full bg-amber-400" style={{ width: `${Math.min(r.pct, 100)}%` }} />
                        </div>
                        <span className="text-[10px] text-amber-600 font-semibold">{r.pct}%</span>
                      </div>
                      <Link href={`/admin/report/${r.referenceNumber}`} className="text-xs text-blue-600 font-semibold hover:underline">View →</Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-amber-50 border-b border-amber-100">
                  <tr>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Reference</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Category</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Address</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Severity</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Time remaining</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Progress</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Assigned to</th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-50">
                  {atRisk.map((r) => {
                    const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                    return (
                      <tr key={r.id} className="hover:bg-amber-50/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.referenceNumber}</td>
                        <td className="px-4 py-3 text-gray-800">{cat?.icon} {cat?.label ?? r.category}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">{r.address}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <SeverityDot severity={r.severity} />
                            <span className="capitalize text-xs text-gray-600">{r.severity}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-bold text-amber-600">{formatHoursLeft(r.hoursLeft)}</span>
                          <span className="text-xs text-amber-400 ml-1">left</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-[100px]">
                            <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${Math.min(r.pct, 100)}%` }} />
                            </div>
                            <span className="text-[10px] text-amber-600 font-semibold w-8 text-right">{r.pct}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {r.assignedTo
                            ? <span className="text-xs text-gray-600">{r.assignedTo.name ?? r.assignedTo.email}</span>
                            : <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">Unassigned</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/report/${r.referenceNumber}`} className="text-xs text-blue-600 hover:underline font-medium">View →</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* No issues banner */}
        {breached.length === 0 && atRisk.length === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-2xl px-6 py-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-green-800 text-sm">All reports are within SLA</p>
              <p className="text-xs text-green-600 mt-0.5">No breaches or at-risk reports right now.</p>
            </div>
          </div>
        )}

        {/* Category breakdown */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Category breakdown</h2>
            <p className="text-xs text-gray-400 mt-0.5">Open report SLA health per category · 30-day completion rate</p>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-gray-50">
            {catRows.length === 0 ? (
              <p className="px-5 py-6 text-xs text-center text-gray-400">No open or recently resolved reports.</p>
            ) : catRows.map((c) => {
              const rate = pct(c.met, c.met + c.missed);
              return (
                <div key={c.id} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{c.icon} {c.label}</p>
                      <p className="text-[10px] text-gray-400">{c.department} · SLA {formatSlaWindow(c.slaHours)}</p>
                    </div>
                    {metRateBadge(rate)}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-red-50 rounded-lg py-1.5">
                      <p className={`text-base font-bold ${c.breached > 0 ? "text-red-600" : "text-gray-300"}`}>{c.breached}</p>
                      <p className="text-[9px] text-gray-400 uppercase tracking-wide">Breached</p>
                    </div>
                    <div className="bg-amber-50 rounded-lg py-1.5">
                      <p className={`text-base font-bold ${c.atRisk > 0 ? "text-amber-600" : "text-gray-300"}`}>{c.atRisk}</p>
                      <p className="text-[9px] text-gray-400 uppercase tracking-wide">At Risk</p>
                    </div>
                    <div className="bg-green-50 rounded-lg py-1.5">
                      <p className="text-base font-bold text-green-600">{c.onTrack}</p>
                      <p className="text-[9px] text-gray-400 uppercase tracking-wide">On Track</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Category</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">Department</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600">SLA</th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600">Open</th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-red-600">Breached</th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-amber-600">At Risk</th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-green-600">On Track</th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600">30d Met Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {catRows.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-gray-400">No open or recently resolved reports.</td></tr>
                ) : catRows.map((c) => {
                  const rate = pct(c.met, c.met + c.missed);
                  return (
                    <tr key={c.id} className={`hover:bg-gray-50 transition-colors ${c.breached > 0 ? "bg-red-50/20" : ""}`}>
                      <td className="px-4 py-3 font-medium text-gray-800">{c.icon} {c.label}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{c.department}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{formatSlaWindow(c.slaHours)}</td>
                      <td className="px-4 py-3 text-center text-sm font-semibold text-gray-700">{c.open}</td>
                      <td className="px-4 py-3 text-center">
                        {c.breached > 0
                          ? <span className="text-sm font-bold text-red-600">{c.breached}</span>
                          : <span className="text-sm text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {c.atRisk > 0
                          ? <span className="text-sm font-bold text-amber-600">{c.atRisk}</span>
                          : <span className="text-sm text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-center text-sm font-semibold text-green-600">{c.onTrack}</td>
                      <td className="px-4 py-3 text-center">{metRateBadge(rate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 30d completion summary */}
        {totalResolved > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">30-day SLA compliance</h2>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-800">{totalResolved}</p>
                <p className="text-xs text-gray-400 mt-0.5">resolved</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{totalMet}</p>
                <p className="text-xs text-gray-400 mt-0.5">SLA met</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{totalMissed}</p>
                <p className="text-xs text-gray-400 mt-0.5">SLA missed</p>
              </div>
            </div>
            <div className="relative">
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="h-2 rounded-full bg-green-500 transition-all"
                  style={{ width: `${overallMetRate ?? 0}%` }}
                />
              </div>
              {overallMetRate !== null && (
                <p className="text-[10px] text-gray-400 mt-1 text-right">{overallMetRate}% compliance rate</p>
              )}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
