import { prisma } from "@/lib/db";
import { CATEGORIES } from "@/lib/categories";
import { ReportsGrid } from "@/components/admin/ReportsGrid";
import type { ReportSummary, ReportStatus, Severity } from "@/types";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports — Admin" };

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "open", label: "Open (all active)" },
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In review" },
  { value: "assigned", label: "Assigned" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const SEVERITY_OPTIONS = [
  { value: "", label: "All severities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

interface SearchParams {
  from?: string;
  to?: string;
  status?: string;
  category?: string;
  severity?: string;
  q?: string;
}

function buildWhere(p: SearchParams): Prisma.ReportWhereInput {
  const where: Prisma.ReportWhereInput = {};

  if (p.from || p.to) {
    where.createdAt = {};
    if (p.from) (where.createdAt as Prisma.DateTimeFilter).gte = new Date(p.from);
    if (p.to) {
      // include the full end day
      const end = new Date(p.to);
      end.setHours(23, 59, 59, 999);
      (where.createdAt as Prisma.DateTimeFilter).lte = end;
    }
  }

  if (p.status === "open") {
    where.status = { in: ["submitted", "in_review", "assigned"] };
  } else if (p.status) {
    where.status = p.status as ReportStatus;
  }

  if (p.category) where.category = p.category;
  if (p.severity) where.severity = p.severity as Severity;

  if (p.q?.trim()) {
    const q = p.q.trim();
    where.OR = [
      { referenceNumber: { contains: q } },
      { address: { contains: q } },
      { description: { contains: q } },
    ];
  }

  return where;
}

function activeFilterCount(p: SearchParams) {
  return [p.from, p.to, p.status, p.category, p.severity, p.q?.trim()].filter(Boolean).length;
}

interface Props {
  searchParams: Promise<SearchParams>;
}

export default async function AdminReportsPage({ searchParams }: Props) {
  const params = await searchParams;

  const where = buildWhere(params);

  const [total, statusCounts, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.groupBy({
      by: ["status"],
      where,
      _count: true,
    }),
    prisma.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 250,
      select: {
        id: true,
        referenceNumber: true,
        category: true,
        subType: true,
        description: true,
        severity: true,
        status: true,
        latitude: true,
        longitude: true,
        address: true,
        photoUrl: true,
        routedTo: true,
        assignedAt: true,
        createdAt: true,
        updatedAt: true,
        assignedTo: { select: { name: true, email: true } },
      },
    }),
  ]);

  const toSummary = (r: typeof reports[number]): ReportSummary => ({
    ...r,
    severity: r.severity as Severity,
    status: r.status as ReportStatus,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    assignedAt: r.assignedAt?.toISOString() ?? null,
    assignedToName: r.assignedTo?.name ?? r.assignedTo?.email ?? null,
  });

  const countByStatus = Object.fromEntries(statusCounts.map((g) => [g.status, g._count]));
  const openCount = (countByStatus.submitted ?? 0) + (countByStatus.in_review ?? 0) + (countByStatus.assigned ?? 0);
  const resolvedCount = (countByStatus.resolved ?? 0) + (countByStatus.closed ?? 0);

  const hasFilters = activeFilterCount(params) > 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {hasFilters ? `${total.toLocaleString()} result${total !== 1 ? "s" : ""} for current filters` : `All ${total.toLocaleString()} reports`}
          {total === 250 ? " (showing first 250)" : ""}
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total matched", value: total, color: "text-gray-900", bg: "bg-gray-50 border-gray-200" },
          { label: "Open / active", value: openCount, color: "text-blue-700", bg: "bg-blue-50 border-blue-200" },
          { label: "Resolved / closed", value: resolvedCount, color: "text-green-700", bg: "bg-green-50 border-green-200" },
          {
            label: "High severity",
            value: reports.filter((r) => r.severity === "high").length,
            color: "text-red-700",
            bg: "bg-red-50 border-red-200",
          },
        ].map((s) => (
          <div key={s.label} className={`rounded-2xl border p-4 ${s.bg}`}>
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.value.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter form */}
      <form method="GET" className="bg-white rounded-2xl border border-gray-200 p-4 mb-6 shadow-sm">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-3">

          {/* Date from */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">From</label>
            <input
              type="date"
              name="from"
              defaultValue={params.from ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          {/* Date to */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">To</label>
            <input
              type="date"
              name="to"
              defaultValue={params.to ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Status</label>
            <select
              name="status"
              defaultValue={params.status ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Category</label>
            <select
              name="category"
              defaultValue={params.category ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
              ))}
            </select>
          </div>

          {/* Severity */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Severity</label>
            <select
              name="severity"
              defaultValue={params.severity ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {SEVERITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Search</label>
            <input
              type="search"
              name="q"
              placeholder="Reference, address…"
              defaultValue={params.q ?? ""}
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Action row */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="submit"
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
          >
            Apply filters
          </button>
          {hasFilters && (
            <a
              href="/admin/reports"
              className="px-5 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition-colors"
            >
              Clear all
            </a>
          )}
          {/* Quick presets */}
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            <span className="text-[11px] text-gray-400 font-medium">Quick:</span>
            {[
              { label: "Today", from: new Date().toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) },
              {
                label: "This week",
                from: (() => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return d.toISOString().slice(0, 10); })(),
                to: new Date().toISOString().slice(0, 10),
              },
              {
                label: "This month",
                from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
                to: new Date().toISOString().slice(0, 10),
              },
              {
                label: "Last 30 days",
                from: (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10); })(),
                to: new Date().toISOString().slice(0, 10),
              },
            ].map((preset) => {
              const isActive = params.from === preset.from && params.to === preset.to && !params.status && !params.category && !params.severity && !params.q;
              const url = `/admin/reports?from=${preset.from}&to=${preset.to}`;
              return (
                <a
                  key={preset.label}
                  href={url}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {preset.label}
                </a>
              );
            })}
          </div>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100">
            {params.from && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                From: {params.from}
              </span>
            )}
            {params.to && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                To: {params.to}
              </span>
            )}
            {params.status && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                Status: {STATUS_OPTIONS.find((o) => o.value === params.status)?.label ?? params.status}
              </span>
            )}
            {params.category && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                {CATEGORIES.find((c) => c.id === params.category)?.icon}{" "}
                {CATEGORIES.find((c) => c.id === params.category)?.label ?? params.category}
              </span>
            )}
            {params.severity && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                Severity: {params.severity}
              </span>
            )}
            {params.q?.trim() && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] text-blue-700 font-medium">
                Search: &ldquo;{params.q}&rdquo;
              </span>
            )}
          </div>
        )}
      </form>

      {/* Results */}
      <ReportsGrid reports={reports.map(toSummary)} />

      {total > 250 && (
        <p className="text-xs text-gray-400 text-center mt-4">
          Showing first 250 of {total.toLocaleString()} results — narrow your filters to see specific reports.
        </p>
      )}
    </div>
  );
}
