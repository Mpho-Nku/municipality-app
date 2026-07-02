"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { StatusUpdateForm } from "@/components/admin/StatusUpdateForm";
import { AssignEmployeeForm } from "@/components/admin/AssignEmployeeForm";
import { CommentSection } from "@/components/CommentSection";
import { RatingDisplay } from "@/components/RatingWidget";
import { IssueTracker } from "@/components/admin/IssueTracker";
import { CATEGORY_MAP } from "@/lib/categories";
import { APP_CONFIG } from "@/lib/config";
import type { ReportDetail, ReportStatus, StatusUpdateEntry } from "@/types";
import type { DuplicateMatch } from "@/lib/dedup";
import { computePriority } from "@/lib/priority";

interface StaffUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  department: string | null;
  skills: string | null;
  status: "available" | "scheduled";
  activeCount: number;
}

interface AssignedBy {
  id: string;
  name: string | null;
  email: string;
}

const LeafletPinMap = dynamic(() => import("@/components/map/LeafletPinMap"), {
  ssr: false,
  loading: () => <div className="w-full h-48 bg-gray-100 rounded-xl animate-pulse" />,
});

function getAdminToken(): string {
  const match = document.cookie.match(/admin_token=([^;]+)/);
  return match ? match[1] : "";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminReportDetailPage() {
  const { reference } = useParams<{ reference: string }>();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [assignedTo, setAssignedTo] = useState<StaffUser | null>(null);
  const [assignedBy, setAssignedBy] = useState<AssignedBy | null>(null);
  const [assignedAt, setAssignedAt] = useState<string | null>(null);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [sessionUserId, setSessionUserId] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [similarReports, setSimilarReports] = useState<DuplicateMatch[]>([]);
  const [dupLoading, setDupLoading] = useState(true);

  useEffect(() => {
    const token = getAdminToken();
    const headers = { [APP_CONFIG.adminTokenHeader]: token };
    Promise.all([
      fetch(`/api/reports/${reference}`, { headers }).then((r) => r.json()),
      fetch("/api/admin/staff", { headers }).then((r) => r.json()),
      fetch("/api/auth/session").then((r) => r.json()).catch(() => null),
    ])
      .then(([reportData, staffData, sessionData]) => {
        if (reportData.error) { setError(reportData.error); return; }
        setReport(reportData);
        setAssignedBy(reportData.assignedBy ?? null);
        setAssignedAt(reportData.assignedAt ?? null);
        if (Array.isArray(staffData)) {
          setStaffUsers(staffData);
          if (reportData.assignedTo) {
            const match = (staffData as StaffUser[]).find((u) => u.id === reportData.assignedTo.id);
            setAssignedTo(match ?? { ...reportData.assignedTo, status: "scheduled", activeCount: 1 });
          }
        }
        if (sessionData?.user?.id) setSessionUserId(sessionData.user.id);
      })
      .catch(() => setError("Failed to load report."))
      .finally(() => setLoading(false));
  }, [reference]);

  useEffect(() => {
    const token = getAdminToken();
    fetch(`/api/admin/reports/${reference}/duplicates`, {
      headers: { [APP_CONFIG.adminTokenHeader]: token },
    })
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data.duplicates)) setSimilarReports(data.duplicates); })
      .catch(() => {})
      .finally(() => setDupLoading(false));
  }, [reference]);

  function handleStatusUpdated(newStatus: ReportStatus, note: string) {
    if (!report) return;
    const newUpdate: StatusUpdateEntry = {
      id: Math.random().toString(),
      status: newStatus,
      note: note || null,
      createdAt: new Date().toISOString(),
    };
    setReport({ ...report, status: newStatus, statusUpdates: [...report.statusUpdates, newUpdate] });
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="h-5 w-48 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="px-6 py-6 max-w-[1200px]">
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 h-40 animate-pulse" />
              ))}
            </div>
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 h-32 animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center bg-white rounded-2xl border border-gray-100 p-10 max-w-sm">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="text-gray-800 font-semibold mb-1">{error ?? "Report not found"}</p>
          <Link href="/admin" className="text-sm text-blue-600 hover:underline">← Back to dashboard</Link>
        </div>
      </main>
    );
  }

  const cat = CATEGORY_MAP[report.category as keyof typeof CATEGORY_MAP];
  const token = typeof window !== "undefined" ? getAdminToken() : "";

  const statusColor: Record<string, string> = {
    submitted: "bg-gray-100 text-gray-700",
    in_review: "bg-blue-100 text-blue-700",
    assigned: "bg-purple-100 text-purple-700",
    resolved: "bg-green-100 text-green-700",
    closed: "bg-gray-200 text-gray-500",
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Page header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-12 z-20">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin"
              className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              title="Back to dashboard"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </Link>
            <span className="text-gray-300">|</span>
            <span className="font-mono text-sm text-gray-500">{report.referenceNumber}</span>
            <div className="flex gap-2">
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
            </div>
          </div>
          <div className="shrink-0 text-xs text-gray-400">
            {formatDate(report.createdAt)}
          </div>
        </div>
      </div>

      <div className="px-4 md:px-6 py-6 max-w-[1200px]">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">

          {/* ── Left column: report info ── */}
          <div className="space-y-4">

            {/* Report details card */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-base shrink-0">
                  {cat?.icon ?? "📋"}
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 text-sm">{cat?.label ?? report.category}</h2>
                  <p className="text-xs text-gray-400">Routed to {report.routedTo}</p>
                </div>
              </div>
              <div className="px-6 py-4">
                <dl className="space-y-3 text-sm">
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-gray-400 font-medium">Address</dt>
                    <dd className="text-gray-800">{report.address}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-gray-400 font-medium">Coordinates</dt>
                    <dd className="font-mono text-xs text-gray-600">{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-gray-400 font-medium">Description</dt>
                    <dd className="text-gray-800 whitespace-pre-wrap leading-relaxed">{report.description}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-gray-400 font-medium">Submitted</dt>
                    <dd className="text-gray-600">{formatDate(report.createdAt)}</dd>
                  </div>
                  {report.reporter && !report.reporter.anonymous && (
                    <>
                      {report.reporter.name && (
                        <div className="grid grid-cols-[100px_1fr] gap-2">
                          <dt className="text-gray-400 font-medium">Reporter</dt>
                          <dd className="text-gray-800">{report.reporter.name}</dd>
                        </div>
                      )}
                      {report.reporter.email && (
                        <div className="grid grid-cols-[100px_1fr] gap-2">
                          <dt className="text-gray-400 font-medium">Email</dt>
                          <dd><a href={`mailto:${report.reporter.email}`} className="text-blue-600 hover:underline text-xs">{report.reporter.email}</a></dd>
                        </div>
                      )}
                    </>
                  )}
                </dl>
              </div>
            </div>

            {/* Map */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Location</h3>
              <LeafletPinMap lat={report.latitude} lng={report.longitude} onPin={() => {}} readonly />
            </div>

            {/* Photo */}
            {report.photoUrl && (
              <div className="bg-white rounded-2xl border border-gray-100 p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Photo evidence</h3>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={report.photoUrl}
                  alt="Reported issue"
                  className="w-full max-h-72 object-cover rounded-xl"
                />
                <a
                  href={report.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-600 hover:underline mt-2 inline-block"
                >
                  Open full size ↗
                </a>
              </div>
            )}

            {/* Timeline */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-800 mb-4 text-sm">Status timeline</h3>
              <StatusTimeline updates={report.statusUpdates} />
            </div>

            {/* Resolution tasks / issue tracking */}
            <IssueTracker
              referenceNumber={report.referenceNumber}
              staffUsers={staffUsers}
            />

            {/* Resident rating */}
            {report.rating && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h3 className="font-semibold text-gray-800 mb-3 text-sm">Resident rating</h3>
                <RatingDisplay
                  rating={report.rating}
                  comment={report.ratingComment}
                  ratedAt={report.ratedAt}
                />
              </div>
            )}

            {/* Comments */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-800 mb-4 text-sm">Internal notes &amp; comments</h3>
              <CommentSection
                referenceNumber={report.referenceNumber}
                currentUserId={sessionUserId}
                currentUserRole="admin"
              />
            </div>
          </div>

          {/* ── Right column: actions ── */}
          <div className="space-y-4 xl:sticky xl:top-28">

            {/* Status + Priority indicator */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Current status</p>
                <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold capitalize ${statusColor[report.status] ?? "bg-gray-100 text-gray-700"}`}>
                  {report.status.replace("_", " ")}
                </span>
              </div>
              {(() => {
                const priority = computePriority({
                  severity: report.severity,
                  category: report.category,
                  createdAt: report.createdAt,
                  status: report.status,
                  assignedAt: report.assignedAt,
                });
                return (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">AI Priority</p>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${priority.badgeClass}`}>
                        <span className={`w-2 h-2 rounded-full ${priority.dotClass}`} />
                        {priority.label}
                      </span>
                      <span className="text-xs text-gray-400">{priority.score}/100</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Assign employee */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-800 mb-4 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                </svg>
                Assign employee
              </h3>
              <AssignEmployeeForm
                referenceNumber={report.referenceNumber}
                reportDepartment={report.routedTo}
                currentAssignee={assignedTo}
                assignedBy={assignedBy}
                assignedAt={assignedAt}
                staffUsers={staffUsers}
              />
            </div>

            {/* Update status */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-800 mb-4 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                Update status
              </h3>
              <StatusUpdateForm
                referenceNumber={report.referenceNumber}
                currentStatus={report.status}
                adminToken={token}
                onUpdated={handleStatusUpdated}
              />
            </div>

            {/* Similar / duplicate reports */}
            {(dupLoading || similarReports.length > 0) && (
              <div className={`rounded-2xl border p-4 ${similarReports.some(d => d.confidence === "likely") ? "bg-amber-50 border-amber-200" : "bg-white border-gray-100"}`}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Similar reports
                </p>
                {dupLoading ? (
                  <div className="space-y-2">
                    {[1, 2].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {similarReports.map((d) => (
                      <Link
                        key={d.referenceNumber}
                        href={`/admin/report/${d.referenceNumber}`}
                        className="block bg-white rounded-xl border border-gray-200 px-3 py-2.5 hover:border-blue-300 hover:bg-blue-50/30 transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-xs text-gray-500 group-hover:text-blue-600">{d.referenceNumber}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${d.confidence === "likely" ? "bg-amber-100 text-amber-700" : "bg-yellow-100 text-yellow-700"}`}>
                              {d.confidence === "likely" ? "Likely" : "Possible"}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {d.distanceMeters < 1000 ? `${d.distanceMeters}m` : `${(d.distanceMeters / 1000).toFixed(1)}km`}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{d.description}</p>
                        <p className="text-[10px] text-gray-400 mt-1 truncate">📍 {d.address}</p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full capitalize ${d.status === "resolved" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                            {d.status.replace("_", " ")}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {Math.round(d.score * 100)}% match
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick links */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Quick links</p>
              <div className="space-y-1.5">
                <a
                  href={`/report/${report.referenceNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  View public report page
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
