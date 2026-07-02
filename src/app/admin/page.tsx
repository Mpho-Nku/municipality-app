import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/categories";
import { ReportsGrid } from "@/components/admin/ReportsGrid";
import { APP_CONFIG } from "@/lib/config";
import { auth } from "@/auth";
import { EscalateButton } from "@/components/admin/EscalateButton";
import { AnalyticsCharts } from "@/components/admin/AnalyticsCharts";
import { HotspotAlert } from "@/components/admin/HotspotAlert";
import { detectHotspots } from "@/lib/hotspots";
import { getSlaResult } from "@/lib/sla";
import { computePriority } from "@/lib/priority";
import type { ReportSummary, ReportStatus, Severity } from "@/types";

interface SearchParams { category?: string; status?: string; severity?: string; page?: string; }
interface Props { searchParams: Promise<SearchParams>; }

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  in_review: "In review",
  assigned: "Assigned",
  resolved: "Resolved",
  closed: "Closed",
};

export default async function AdminDashboard({ searchParams }: Props) {
  const [session, cookieStore] = await Promise.all([auth(), cookies()]);
  const adminToken = cookieStore.get("admin_token")?.value;
  const isAdmin = session?.user.role === "admin" || adminToken === process.env.ADMIN_TOKEN;
  if (!isAdmin) redirect("/admin/login");

  const sp = await searchParams;
  const category = sp.category;
  const status = sp.status as ReportStatus | undefined;
  const severity = sp.severity as Severity | undefined;
  const page = parseInt(sp.page ?? "1", 10);
  const limit = 20;
  const skip = (page - 1) * limit;

  const where = {
    ...(category && { category }),
    ...(status && { status }),
    ...(severity && { severity }),
  };

  const overdueThreshold = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [
    reports, total, openCount, resolvedCount, highCount, overdueCount, ratingAgg,
    categoryGroups, recentReports, openReportsRaw, activeAnnouncements,
  ] = await Promise.all([
    prisma.report.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit, include: { assignedTo: { select: { name: true, email: true } } } }),
    prisma.report.count({ where }),
    prisma.report.count({ where: { status: { notIn: ["resolved", "closed"] } } }),
    prisma.report.count({ where: { status: { in: ["resolved", "closed"] } } }),
    prisma.report.count({ where: { severity: "high", status: { notIn: ["resolved", "closed"] } } }),
    prisma.report.count({
      where: {
        status: { in: ["assigned", "in_review", "submitted"] },
        assignedToId: { not: null },
        assignedAt: { lte: overdueThreshold },
      },
    }),
    prisma.report.aggregate({ where: { rating: { not: null } }, _avg: { rating: true }, _count: { rating: true } }),
    // Category totals for analytics
    prisma.report.groupBy({ by: ["category"], _count: { id: true }, orderBy: { _count: { id: "desc" } } }),
    // Recent reports for 14-day trend
    prisma.report.findMany({
      where: { createdAt: { gte: fourteenDaysAgo } },
      select: { createdAt: true },
    }),
    // Open reports for hotspot detection + priority queue
    prisma.report.findMany({
      where: { status: { notIn: ["resolved", "closed"] } },
      select: { id: true, referenceNumber: true, latitude: true, longitude: true, category: true, severity: true, address: true, status: true, createdAt: true, assignedAt: true },
    }),
    // Active service announcements
    prisma.serviceAnnouncement.findMany({
      where: { status: "active" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  // Open counts per category
  const openByCategory = await prisma.report.groupBy({
    by: ["category"],
    where: { status: { notIn: ["resolved", "closed"] } },
    _count: { id: true },
  });
  const openMap: Record<string, number> = {};
  for (const row of openByCategory) openMap[row.category] = row._count.id;

  // Build category stats for charts
  const categoryStats = categoryGroups.map((row) => {
    const def = CATEGORY_MAP[row.category as keyof typeof CATEGORY_MAP];
    return {
      category: row.category,
      label: def?.label ?? row.category,
      icon: def?.icon ?? "📋",
      count: row._count.id,
      open: openMap[row.category] ?? 0,
    };
  });

  // Build 14-day daily stats
  const dayMap: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toLocaleDateString("en-ZA", { weekday: "short", day: "numeric" });
    dayMap[key] = 0;
  }
  for (const r of recentReports) {
    const key = new Date(r.createdAt).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric" });
    if (key in dayMap) dayMap[key]++;
  }
  const dailyStats = Object.entries(dayMap).map(([date, reports]) => ({ date, reports }));

  type RawReport = {
    id: string; referenceNumber: string; category: string; subType: string | null;
    description: string; severity: string; status: string; latitude: number; longitude: number;
    address: string; photoUrl: string | null; routedTo: string; createdAt: Date; updatedAt: Date;
    assignedAt: Date | null;
    assignedTo: { name: string | null; email: string } | null;
  };

  const toSummary = (r: RawReport): ReportSummary => ({
    ...r,
    severity: r.severity as Severity,
    status: r.status as ReportStatus,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    assignedAt: r.assignedAt?.toISOString() ?? null,
    assignedToName: r.assignedTo?.name ?? r.assignedTo?.email ?? null,
  });

  const serialized = (reports as RawReport[]).map(toSummary);
  const totalPages = Math.ceil(total / limit);

  // SLA analysis — computed from already-fetched open reports (no extra DB query)
  type OpenRaw = { id: string; referenceNumber: string; latitude: number; longitude: number; category: string; severity: string; address: string; status: string; createdAt: Date; assignedAt: Date | null };
  const openRaw = openReportsRaw as OpenRaw[];

  let slaBreached = 0, slaAtRisk = 0;
  for (const r of openRaw) {
    const { status } = getSlaResult(r.category, r.createdAt);
    if (status === "breached") slaBreached++;
    else if (status === "at_risk") slaAtRisk++;
  }

  // Priority queue — top 5 open reports by computed priority score
  const priorityQueue = openRaw
    .map((r) => ({
      ...r,
      priority: computePriority({ severity: r.severity, category: r.category, createdAt: r.createdAt, status: r.status, assignedAt: r.assignedAt }),
      sla: getSlaResult(r.category, r.createdAt),
    }))
    .sort((a, b) => b.priority.score - a.priority.score)
    .slice(0, 5);

  // Hotspot detection — cluster open reports by proximity
  const hotspots = detectHotspots(
    openRaw.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  );
  const resolutionRate = (openCount + resolvedCount) > 0
    ? Math.round((resolvedCount / (openCount + resolvedCount)) * 100)
    : null;

  const isFiltered = !!(category || status || severity);

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
            <p className="text-xs text-gray-500 mt-0.5">{APP_CONFIG.municipalityName} — Overview</p>
          </div>
          <div className="flex items-center gap-2">
            {isFiltered && (
              <Link href="/admin" className="px-3 py-1.5 text-xs font-semibold text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                Clear filters
              </Link>
            )}
            <Link href="/admin/staff" className="px-3 py-1.5 text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
              Staff →
            </Link>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 py-6 space-y-6 max-w-[1400px]">

        {/* Active announcements */}
        {activeAnnouncements.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-base">📢</span>
                <h2 className="font-semibold text-amber-900 text-sm">
                  {activeAnnouncements.length} active service notice{activeAnnouncements.length !== 1 ? "s" : ""}
                </h2>
              </div>
              <Link href="/admin/announcements" className="text-xs font-semibold text-amber-700 hover:underline">
                Manage →
              </Link>
            </div>
            <div className="space-y-2">
              {activeAnnouncements.map((a) => (
                <div key={a.id} className="bg-white border border-amber-100 rounded-xl px-3 py-2 flex items-center gap-3">
                  <span className="shrink-0 text-sm">
                    {a.type === "water_outage" ? "💧" : a.type === "load_shedding" ? "⚡" : a.type === "road_closure" ? "🚧" : a.type === "maintenance" ? "🔧" : "📢"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{a.title}</p>
                    {a.area && <p className="text-xs text-gray-400 truncate">📍 {a.area}</p>}
                  </div>
                  <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">ACTIVE</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KPI cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total</p>
              <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                <svg className="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
            </div>
            <p className="text-3xl font-extrabold text-gray-900">{total.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">Reports ever submitted</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Open</p>
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
            <p className="text-3xl font-extrabold text-blue-600">{openCount.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">Awaiting resolution</p>
          </div>

          <div className={`bg-white rounded-2xl border p-5 ${highCount > 0 ? "border-red-200" : "border-gray-100"}`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">High severity</p>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${highCount > 0 ? "bg-red-50" : "bg-gray-100"}`}>
                <svg className={`w-4 h-4 ${highCount > 0 ? "text-red-500" : "text-gray-400"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
            </div>
            <p className={`text-3xl font-extrabold ${highCount > 0 ? "text-red-600" : "text-gray-900"}`}>{highCount.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">Open high-priority issues</p>
          </div>

          <div className={`bg-white rounded-2xl border p-5 ${slaBreached > 0 ? "border-red-200" : slaAtRisk > 0 ? "border-amber-200" : "border-gray-100"}`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">SLA breached</p>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${slaBreached > 0 ? "bg-red-50" : "bg-gray-100"}`}>
                <svg className={`w-4 h-4 ${slaBreached > 0 ? "text-red-500" : "text-gray-400"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
            </div>
            <p className={`text-3xl font-extrabold ${slaBreached > 0 ? "text-red-600" : "text-gray-900"}`}>{slaBreached.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">{slaAtRisk > 0 ? `+${slaAtRisk} at risk` : "Past resolution deadline"}</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Rating</p>
              <div className="w-8 h-8 rounded-lg bg-yellow-50 flex items-center justify-center">
                <svg className="w-4 h-4 text-yellow-500" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
            </div>
            {ratingAgg._avg.rating !== null ? (
              <>
                <p className="text-3xl font-extrabold text-yellow-600">{ratingAgg._avg.rating.toFixed(1)}</p>
                <p className="text-xs text-gray-400 mt-1">{ratingAgg._count.rating} resident ratings</p>
              </>
            ) : (
              <>
                <p className="text-3xl font-extrabold text-gray-300">—</p>
                <p className="text-xs text-gray-400 mt-1">No ratings yet</p>
              </>
            )}
          </div>
        </div>

        {/* Resolution rate banner */}
        {resolutionRate !== null && (
          <div className="bg-white rounded-2xl border border-gray-100 px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Resolution rate</p>
                <p className="text-2xl font-extrabold text-green-600 mt-0.5">{resolutionRate}%</p>
              </div>
              <div className="flex-1 min-w-48">
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="bg-green-500 h-2.5 rounded-full transition-all" style={{ width: `${resolutionRate}%` }} />
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>{resolvedCount} resolved</span>
                  <span>{openCount} open</span>
                </div>
              </div>
            </div>
            <div className="text-right shrink-0 hidden sm:block">
              <p className="text-xs text-gray-400">Total submitted</p>
              <p className="text-lg font-bold text-gray-700">{total.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Overdue alert */}
        {overdueCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-amber-900 text-sm">
                  {overdueCount} report{overdueCount !== 1 ? "s" : ""} overdue
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Assigned more than 24h ago with no resolution. Send escalation notifications now.
                </p>
              </div>
            </div>
            <EscalateButton />
          </div>
        )}

        {/* SLA alert */}
        {(slaBreached > 0 || slaAtRisk > 0) && (
          <div className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${slaBreached > 0 ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${slaBreached > 0 ? "bg-red-100" : "bg-amber-100"}`}>
                <svg className={`w-5 h-5 ${slaBreached > 0 ? "text-red-600" : "text-amber-600"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <div>
                <p className={`font-semibold text-sm ${slaBreached > 0 ? "text-red-900" : "text-amber-900"}`}>
                  {slaBreached > 0 && `${slaBreached} SLA breach${slaBreached !== 1 ? "es" : ""}`}
                  {slaBreached > 0 && slaAtRisk > 0 && " · "}
                  {slaAtRisk > 0 && `${slaAtRisk} at risk`}
                </p>
                <p className={`text-xs mt-0.5 ${slaBreached > 0 ? "text-red-700" : "text-amber-700"}`}>
                  Reports past their category resolution deadline. Review and escalate.
                </p>
              </div>
            </div>
            <Link href="/admin?status=assigned" className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${slaBreached > 0 ? "text-red-700 border-red-300 hover:bg-red-100" : "text-amber-700 border-amber-300 hover:bg-amber-100"}`}>
              View reports →
            </Link>
          </div>
        )}

        {/* Priority queue */}
        {priorityQueue.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Priority queue</h2>
                <p className="text-xs text-gray-400 mt-0.5">Open reports ranked by urgency · severity · age · assignment status</p>
              </div>
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">AI-ranked</span>
            </div>
            <div className="divide-y divide-gray-50">
              {priorityQueue.map((r, i) => {
                const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                return (
                  <Link
                    key={r.id}
                    href={`/admin/report/${r.referenceNumber}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors group"
                  >
                    {/* Rank */}
                    <span className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[11px] font-bold text-gray-500 shrink-0">
                      {i + 1}
                    </span>
                    {/* Priority dot */}
                    <span className={`w-2 h-2 rounded-full shrink-0 ${r.priority.dotClass}`} />
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-gray-400">{r.referenceNumber}</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${r.priority.badgeClass}`}>
                          {r.priority.label}
                        </span>
                        {r.sla.status === "breached" && (
                          <span className="text-[10px] font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full">SLA breached</span>
                        )}
                        {r.sla.status === "at_risk" && (
                          <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">At risk</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 truncate mt-0.5">
                        {cat?.icon} {cat?.label ?? r.category} · {r.address}
                      </p>
                    </div>
                    {/* Score */}
                    <div className="shrink-0 text-right">
                      <span className={`text-sm font-bold ${r.priority.textClass}`}>{r.priority.score}</span>
                      <p className="text-[10px] text-gray-400 leading-none">/ 100</p>
                    </div>
                    <svg className="w-4 h-4 text-gray-300 group-hover:text-gray-500 shrink-0 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Hotspot clusters */}
        <HotspotAlert hotspots={hotspots} />

        {/* Analytics section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-semibold text-gray-900">Analytics</h2>
              <p className="text-xs text-gray-500 mt-0.5">Issue patterns and submission trends</p>
            </div>
          </div>
          <AnalyticsCharts categoryStats={categoryStats} dailyStats={dailyStats} />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 text-sm">Filter reports</h2>
            {isFiltered && (
              <Link href="/admin" className="text-xs text-blue-600 hover:underline">Clear all</Link>
            )}
          </div>
          <form method="get" action="/admin" className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 items-end">
            <div>
              <label htmlFor="f-category" className="block text-xs font-medium text-gray-600 mb-1.5">Category</label>
              <select id="f-category" name="category" defaultValue={category ?? ""} className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f-status" className="block text-xs font-medium text-gray-600 mb-1.5">Status</label>
              <select id="f-status" name="status" defaultValue={status ?? ""} className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-severity" className="block text-xs font-medium text-gray-600 mb-1.5">Severity</label>
              <select id="f-severity" name="severity" defaultValue={severity ?? ""} className="w-full sm:w-auto px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All severities</option>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                Apply
              </button>
              <Link href="/admin" className="flex-1 sm:flex-none text-center px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
                Reset
              </Link>
            </div>
          </form>
        </div>

        {/* Report table */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">
              Reports
              {isFiltered && <span className="ml-2 text-sm font-normal text-gray-400">({total} results)</span>}
            </h2>
          </div>
          <ReportsGrid reports={serialized} />
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex gap-1.5 justify-center pb-4">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/admin?${new URLSearchParams({ ...(category && { category }), ...(status && { status }), ...(severity && { severity }), page: String(p) })}`}
                className={`w-9 h-9 rounded-lg text-sm font-semibold flex items-center justify-center transition-colors ${
                  p === page
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {p}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
