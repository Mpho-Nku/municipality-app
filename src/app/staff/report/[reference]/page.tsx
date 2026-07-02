import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { CATEGORY_MAP } from "@/lib/categories";
import { StaffStatusUpdateForm } from "@/components/staff/StaffStatusUpdateForm";
import { CommentSection } from "@/components/CommentSection";
import { RatingDisplay } from "@/components/RatingWidget";
import { getSlaResult, formatHoursLeft, SLA_STYLE, SLA_HOURS } from "@/lib/sla";
import type { ReportStatus, Severity, StatusUpdateEntry } from "@/types";
import type { CategoryId } from "@/lib/categories";

export const dynamic = "force-dynamic";


interface Props {
  params: Promise<{ reference: string }>;
}

export default async function StaffReportDetailPage({ params }: Props) {
  const session = await auth();

  if (!session || session.user.role === "user") redirect("/staff");

  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    include: {
      reporter: true,
      statusUpdates: { orderBy: { createdAt: "asc" } },
      assignedTo: { select: { name: true } },
      assignedBy: { select: { name: true } },
    },
  });

  if (!report) notFound();

  // Staff may only view reports assigned to them — notFound() instead of redirect
  // so we don't leak the existence of reports they have no business seeing.
  if (session.user.role === "staff" && report.assignedToId !== session.user.id) {
    notFound();
  }

  const cat = CATEGORY_MAP[report.category as keyof typeof CATEGORY_MAP];

  type RawUpdate = { id: string; status: string; note: string | null; createdAt: Date };
  const updates: StatusUpdateEntry[] = (report.statusUpdates as RawUpdate[]).map((u) => ({
    id: u.id,
    status: u.status as ReportStatus,
    note: u.note,
    createdAt: u.createdAt.toISOString(),
  }));

  const isActive = !["resolved", "closed"].includes(report.status);
  const hoursAssigned = report.assignedAt
    ? Math.floor((Date.now() - report.assignedAt.getTime()) / 3_600_000)
    : null;
  const isOverdue = isActive && hoursAssigned !== null && hoursAssigned >= 24;
  const isMyReport = report.assignedToId === session.user.id;

  const sla = getSlaResult(report.category, report.createdAt);
  const slaStyle = SLA_STYLE[isActive ? sla.status : (sla.status === "missed" ? "missed" : "met")];
  const slaHours = SLA_HOURS[report.category as CategoryId] ?? SLA_HOURS.other;

  return (
    <main className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center gap-3">
          <Link href="/staff" className="text-sm text-blue-600 hover:underline">← Staff portal</Link>
          <span className="text-gray-300">|</span>
          <span className="font-mono text-sm text-gray-600">{report.referenceNumber}</span>
          {isOverdue && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
              ⏰ Overdue {hoursAssigned}h
            </span>
          )}
        </div>

        {/* Overdue warning banner */}
        {isOverdue && isMyReport && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <span className="text-2xl shrink-0">⏰</span>
            <div>
              <p className="font-semibold text-red-800 text-sm">This report is overdue</p>
              <p className="text-xs text-red-600 mt-0.5">
                Assigned {hoursAssigned}h ago without resolution. Please update the status, add a comment explaining the delay, or request re-assignment below.
              </p>
            </div>
          </div>
        )}

        {/* SLA progress bar */}
        <div className={`rounded-2xl border p-4 ${isActive ? (sla.status === "breached" ? "bg-red-50 border-red-200" : sla.status === "at_risk" ? "bg-amber-50 border-amber-200" : "bg-white border-gray-100") : "bg-gray-50 border-gray-100"}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-700">SLA — {slaHours}h resolution target</span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${slaStyle.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${slaStyle.dot}`} />
              {slaStyle.label}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div className={`h-2 rounded-full ${slaStyle.bar} transition-all`} style={{ width: `${Math.min(sla.pct, 100)}%` }} />
          </div>
          <p className="text-xs text-gray-500 mt-1.5">
            {isActive
              ? sla.status === "breached"
                ? `SLA breached — ${formatHoursLeft(Math.abs(sla.hoursLeft))} past deadline`
                : `${formatHoursLeft(sla.hoursLeft)} remaining`
              : sla.status === "missed"
              ? "Resolved after SLA deadline"
              : "Resolved within SLA"}
          </p>
        </div>

        {/* Report details */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex flex-wrap gap-2 mb-4">
            <StatusBadge status={report.status as ReportStatus} />
            <SeverityBadge severity={report.severity as Severity} />
          </div>
          <dl className="grid gap-3 text-sm">
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 shrink-0">Category</dt>
              <dd className="font-medium">{cat?.icon} {cat?.label ?? report.category}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 shrink-0">Address</dt>
              <dd>{report.address}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 shrink-0">Description</dt>
              <dd className="whitespace-pre-wrap">{report.description}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-gray-500 w-28 shrink-0">Submitted</dt>
              <dd>{new Date(report.createdAt).toLocaleString()}</dd>
            </div>
            {report.assignedTo && (
              <div className="flex gap-2">
                <dt className="text-gray-500 w-28 shrink-0">Assigned to</dt>
                <dd>
                  {report.assignedTo.name}
                  {report.assignedAt && (
                    <span className="text-gray-400 ml-1 text-xs">
                      · {hoursAssigned}h ago
                      {report.assignedBy?.name && ` · by ${report.assignedBy.name}`}
                    </span>
                  )}
                </dd>
              </div>
            )}
            {report.reporter && !report.reporter.anonymous && report.reporter.name && (
              <div className="flex gap-2">
                <dt className="text-gray-500 w-28 shrink-0">Reporter</dt>
                <dd>{report.reporter.name}</dd>
              </div>
            )}
          </dl>
        </div>

        {report.photoUrl && (
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={report.photoUrl} alt="Reported issue" className="w-full max-h-72 object-cover rounded-xl" />
          </div>
        )}

        {/* Timeline */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Timeline</h2>
          <StatusTimeline updates={updates} />
        </div>

        {/* Status update */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Update status</h2>
          <StaffStatusUpdateForm
            referenceNumber={report.referenceNumber}
            currentStatus={report.status as ReportStatus}
          />
        </div>

        {/* Resident rating — read-only for staff */}
        {report.rating && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-800 mb-3">Resident rating</h2>
            <RatingDisplay
              rating={report.rating}
              comment={report.ratingComment}
              ratedAt={report.ratedAt?.toISOString() ?? null}
            />
          </div>
        )}

        {/* Comments & notes */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            Comments &amp; notes
            {isOverdue && <span className="text-xs font-normal text-red-600">— please explain the delay or request re-assignment</span>}
          </h2>
          <CommentSection
            referenceNumber={report.referenceNumber}
            currentUserId={session.user.id}
            currentUserRole={session.user.role}
          />
        </div>
      </div>
    </main>
  );
}
