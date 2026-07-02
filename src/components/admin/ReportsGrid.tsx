"use client";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/Badge";
import { CATEGORY_MAP } from "@/lib/categories";
import { getSlaResult, formatHoursLeft, SLA_STYLE } from "@/lib/sla";
import { computePriority } from "@/lib/priority";
import type { ReportSummary } from "@/types";

interface Props {
  reports: ReportSummary[];
}

const CLOSED_STATUSES = ["resolved", "closed"];

export function ReportsGrid({ reports }: Props) {
  if (reports.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No reports match the current filters.
      </div>
    );
  }

  return (
    <>
      {/* Mobile card list */}
      <div className="sm:hidden space-y-3">
        {reports.map((r) => {
          const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
          const isOpen = !CLOSED_STATUSES.includes(r.status);
          const sla = getSlaResult(r.category, new Date(r.createdAt));
          const style = SLA_STYLE[isOpen ? sla.status : "on_track"];
          const showSla = isOpen && (sla.status === "breached" || sla.status === "at_risk");
          const priority = computePriority({ severity: r.severity, category: r.category, createdAt: r.createdAt, status: r.status, assignedAt: r.assignedAt });

          return (
            <div
              key={r.id}
              className={`bg-white rounded-2xl border p-4 ${sla.status === "breached" && isOpen ? "border-red-200 bg-red-50/20" : "border-gray-100"}`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-xs text-gray-400">{r.referenceNumber}</span>
                <Link
                  href={`/admin/report/${r.referenceNumber}`}
                  className="shrink-0 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
                >
                  View →
                </Link>
              </div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${priority.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${priority.dotClass}`} />
                  {priority.label}
                </span>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-sm font-medium text-gray-900 mb-0.5">
                {cat?.icon} {cat?.label ?? r.category}
              </p>
              <p className="text-xs text-gray-500 truncate">{r.address}</p>
              {/* Assignee */}
              <div className="flex items-center gap-1.5 mt-1.5">
                {r.assignedToName ? (
                  <>
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-bold shrink-0">
                      {r.assignedToName[0].toUpperCase()}
                    </span>
                    <span className="text-xs text-indigo-700 font-medium truncate">{r.assignedToName}</span>
                  </>
                ) : (
                  <span className="text-xs text-gray-400 italic">Unassigned</span>
                )}
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString("en-ZA")}</p>
                {showSla && (
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${style.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    {sla.status === "breached"
                      ? `${formatHoursLeft(sla.hoursLeft)} over`
                      : `${formatHoursLeft(sla.hoursLeft)} left`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Reference</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Category</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Address</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Priority</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Assigned to</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">SLA</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Date</th>
              <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {reports.map((r) => {
              const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
              const isOpen = !CLOSED_STATUSES.includes(r.status);
              const sla = getSlaResult(r.category, new Date(r.createdAt));
              const style = SLA_STYLE[isOpen ? sla.status : "on_track"];
              const showSla = isOpen && (sla.status === "breached" || sla.status === "at_risk");
              const priority = computePriority({ severity: r.severity, category: r.category, createdAt: r.createdAt, status: r.status, assignedAt: r.assignedAt });

              return (
                <tr key={r.id} className={`hover:bg-gray-50 transition-colors ${sla.status === "breached" && isOpen ? "bg-red-50/30" : ""}`}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{r.referenceNumber}</td>
                  <td className="px-4 py-3">
                    <span title={cat?.department}>
                      {cat?.icon} {cat?.label ?? r.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 max-w-[180px] truncate" title={r.address}>
                    {r.address}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${priority.badgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${priority.dotClass}`} />
                        {priority.label}
                      </span>
                      <span className="text-[10px] text-gray-400 capitalize">{r.severity}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3">
                    {r.assignedToName ? (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold shrink-0">
                          {r.assignedToName[0].toUpperCase()}
                        </span>
                        <span className="text-sm text-indigo-700 font-medium truncate max-w-[120px]" title={r.assignedToName}>
                          {r.assignedToName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isOpen ? (
                      <div className="flex flex-col gap-1 min-w-[80px]">
                        {showSla && (
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${style.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                            {sla.status === "breached"
                              ? `${formatHoursLeft(sla.hoursLeft)} over`
                              : `${formatHoursLeft(sla.hoursLeft)} left`}
                          </span>
                        )}
                        {!showSla && (
                          <span className="text-[10px] text-gray-400">{formatHoursLeft(sla.hoursLeft)} left</span>
                        )}
                        <div className="w-full bg-gray-100 rounded-full h-1">
                          <div
                            className={`h-1 rounded-full ${style.bar} transition-all`}
                            style={{ width: `${Math.min(sla.pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-[10px] text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleDateString("en-ZA")}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/report/${r.referenceNumber}`}
                      className="text-blue-600 hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
