import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Image from "next/image";

export const dynamic = "force-dynamic";

function msToHuman(ms: number): string {
  const hours = ms / (1000 * 60 * 60);
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = hours / 24;
  return `${days.toFixed(1)}d`;
}

function avgResolutionMs(
  reports: Array<{ assignedAt: Date | null; statusUpdates: Array<{ createdAt: Date }> }>
): number | null {
  const times: number[] = [];
  for (const r of reports) {
    if (!r.assignedAt) continue;
    const resolved = r.statusUpdates[0];
    if (!resolved) continue;
    const diff = resolved.createdAt.getTime() - r.assignedAt.getTime();
    if (diff > 0) times.push(diff);
  }
  if (times.length === 0) return null;
  return times.reduce((a, b) => a + b, 0) / times.length;
}

export default async function AnalyticsPage() {
  const [session, cookieStore] = await Promise.all([auth(), cookies()]);
  const adminToken = cookieStore.get("admin_token")?.value;
  const isAdmin = session?.user.role === "admin" || adminToken === process.env.ADMIN_TOKEN;
  if (!isAdmin) redirect("/admin/login");

  const staffList = await prisma.user.findMany({
    where: { role: { in: ["staff", "admin"] } },
    select: {
      id: true, name: true, email: true, image: true, department: true, onLeave: true,
      assignedReports: {
        select: {
          id: true, status: true, assignedAt: true, severity: true,
          statusUpdates: {
            where: { status: { in: ["resolved", "closed"] } },
            orderBy: { createdAt: "asc" },
            take: 1,
            select: { createdAt: true },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  // Overall report counts for context
  const [totalReports, resolvedTotal] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { status: { in: ["resolved", "closed"] } } }),
  ]);

  // Per-staff metrics
  const staffMetrics = staffList.map((s) => {
    const total = s.assignedReports.length;
    const resolved = s.assignedReports.filter((r) => ["resolved", "closed"].includes(r.status)).length;
    const active = s.assignedReports.filter((r) => !["resolved", "closed"].includes(r.status)).length;
    const rate = total > 0 ? Math.round((resolved / total) * 100) : null;
    const avgMs = avgResolutionMs(s.assignedReports);
    return { ...s, total, resolved, active, rate, avgMs };
  });

  // Department rollup
  const deptMap = new Map<string, { total: number; resolved: number; active: number; times: number[] }>();
  for (const s of staffList) {
    const dept = s.department ?? "Unassigned";
    if (!deptMap.has(dept)) deptMap.set(dept, { total: 0, resolved: 0, active: 0, times: [] });
    const d = deptMap.get(dept)!;
    d.total += s.assignedReports.length;
    d.resolved += s.assignedReports.filter((r) => ["resolved", "closed"].includes(r.status)).length;
    d.active += s.assignedReports.filter((r) => !["resolved", "closed"].includes(r.status)).length;
    for (const r of s.assignedReports) {
      if (!r.assignedAt) continue;
      const resolved = r.statusUpdates[0];
      if (!resolved) continue;
      const diff = resolved.createdAt.getTime() - r.assignedAt.getTime();
      if (diff > 0) d.times.push(diff);
    }
  }
  const deptMetrics = [...deptMap.entries()].map(([dept, d]) => ({
    dept,
    total: d.total,
    resolved: d.resolved,
    active: d.active,
    rate: d.total > 0 ? Math.round((d.resolved / d.total) * 100) : null,
    avgMs: d.times.length > 0 ? d.times.reduce((a, b) => a + b, 0) / d.times.length : null,
    staffCount: staffList.filter((s) => (s.department ?? "Unassigned") === dept).length,
  })).sort((a, b) => b.resolved - a.resolved);

  const topPerformers = [...staffMetrics]
    .filter((s) => s.total >= 2)
    .sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))
    .slice(0, 3);

  const overallRate = totalReports > 0 ? Math.round((resolvedTotal / totalReports) * 100) : 0;

  const allTimes: number[] = [];
  for (const s of staffList) {
    for (const r of s.assignedReports) {
      if (!r.assignedAt) continue;
      const res = r.statusUpdates[0];
      if (!res) continue;
      const diff = res.createdAt.getTime() - r.assignedAt.getTime();
      if (diff > 0) allTimes.push(diff);
    }
  }
  const globalAvgMs = allTimes.length > 0 ? allTimes.reduce((a, b) => a + b, 0) / allTimes.length : null;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <h1 className="text-lg font-bold text-gray-900">Performance Analytics</h1>
        <p className="text-xs text-gray-500 mt-0.5">Resolution rates and response times across staff and departments.</p>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Overall resolution rate", value: `${overallRate}%`, sub: `${resolvedTotal} of ${totalReports} reports`, color: "text-green-700" },
            { label: "Avg resolution time", value: globalAvgMs ? msToHuman(globalAvgMs) : "—", sub: "from assignment to resolved", color: "text-blue-700" },
            { label: "Staff members", value: staffList.length.toString(), sub: `${staffMetrics.filter(s => s.onLeave).length} on leave`, color: "text-gray-800" },
            { label: "Active departments", value: deptMap.size.toString(), sub: "with assigned reports", color: "text-gray-800" },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className={`text-2xl font-extrabold ${card.color}`}>{card.value}</p>
              <p className="text-xs font-semibold text-gray-600 mt-0.5 leading-tight">{card.label}</p>
              <p className="text-[11px] text-gray-400 mt-1">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Top performers */}
        {topPerformers.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Top performers</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {topPerformers.map((s, i) => (
                <div key={s.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3">
                  <span className="text-2xl shrink-0">{["🥇", "🥈", "🥉"][i]}</span>
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {s.image ? (
                      <Image src={s.image} alt="" width={36} height={36} className="rounded-full shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                        {(s.name ?? s.email)[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{s.name ?? s.email}</p>
                      <p className="text-xs text-gray-500">{s.rate}% · {s.resolved}/{s.total} resolved</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Department breakdown */}
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Department breakdown</h2>

          {deptMetrics.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">No department data yet.</p>
          )}

          {/* Mobile cards */}
          <div className="sm:hidden space-y-3">
            {deptMetrics.map((d) => (
              <div key={d.dept} className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-gray-900 text-sm">{d.dept}</p>
                  {d.rate !== null ? (
                    <span className={`text-lg font-extrabold ${d.rate >= 70 ? "text-green-600" : d.rate >= 40 ? "text-amber-600" : "text-red-600"}`}>
                      {d.rate}%
                    </span>
                  ) : <span className="text-gray-400 font-bold">—</span>}
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Staff", value: d.staffCount },
                    { label: "Assigned", value: d.total },
                    { label: "Resolved", value: d.resolved },
                    { label: "Avg time", value: d.avgMs ? msToHuman(d.avgMs) : "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-gray-50 rounded-xl p-2">
                      <p className="text-sm font-bold text-gray-800">{value}</p>
                      <p className="text-[10px] text-gray-500">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[540px]">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Department</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Assigned</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Resolved</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rate</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Avg time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {deptMetrics.map((d) => (
                    <tr key={d.dept} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{d.dept}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{d.staffCount}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{d.total}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{d.resolved}</td>
                      <td className="px-4 py-3 text-right">
                        {d.rate !== null ? (
                          <span className={`font-semibold ${d.rate >= 70 ? "text-green-600" : d.rate >= 40 ? "text-amber-600" : "text-red-600"}`}>
                            {d.rate}%
                          </span>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">{d.avgMs ? msToHuman(d.avgMs) : "—"}</td>
                    </tr>
                  ))}
                  {deptMetrics.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">No department data yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Staff leaderboard */}
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Staff leaderboard</h2>

          {/* Mobile card stack */}
          <div className="sm:hidden space-y-3">
            {staffMetrics.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-3">
                  {s.image ? (
                    <Image src={s.image} alt="" width={36} height={36} className="rounded-full shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-sm shrink-0">
                      {(s.name ?? s.email)[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{s.name ?? s.email}</p>
                    <p className="text-xs text-gray-400">{s.department ?? "No department"}{s.onLeave ? " · 🏖 On leave" : ""}</p>
                  </div>
                  {s.rate !== null && (
                    <span className={`text-sm font-bold shrink-0 ${s.rate >= 70 ? "text-green-600" : s.rate >= 40 ? "text-amber-600" : "text-red-600"}`}>
                      {s.rate}%
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-gray-50 rounded-xl p-2">
                    <p className="text-base font-bold text-gray-900">{s.total}</p>
                    <p className="text-[10px] text-gray-500">Assigned</p>
                  </div>
                  <div className="bg-green-50 rounded-xl p-2">
                    <p className="text-base font-bold text-green-700">{s.resolved}</p>
                    <p className="text-[10px] text-gray-500">Resolved</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-2">
                    <p className="text-base font-bold text-blue-700">{s.avgMs ? msToHuman(s.avgMs) : "—"}</p>
                    <p className="text-[10px] text-gray-500">Avg time</p>
                  </div>
                </div>
              </div>
            ))}
            {staffMetrics.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">No staff members yet.</p>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff member</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Department</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Assigned</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Resolved</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Active</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rate</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Avg time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {staffMetrics.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {s.image ? (
                            <Image src={s.image} alt="" width={28} height={28} className="rounded-full shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-xs shrink-0">
                              {(s.name ?? s.email)[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-900">{s.name ?? s.email}</p>
                            {s.onLeave && <p className="text-[10px] text-amber-600">🏖 On leave</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.department ?? <span className="text-gray-400">—</span>}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.total}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.resolved}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.active}</td>
                      <td className="px-4 py-3 text-right">
                        {s.rate !== null ? (
                          <span className={`font-semibold ${s.rate >= 70 ? "text-green-600" : s.rate >= 40 ? "text-amber-600" : "text-red-600"}`}>
                            {s.rate}%
                          </span>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.avgMs ? msToHuman(s.avgMs) : "—"}</td>
                    </tr>
                  ))}
                  {staffMetrics.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-400">No staff members yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
