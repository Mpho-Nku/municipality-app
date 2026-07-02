import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";
import { ActivityFeed } from "@/components/ActivityFeed";
import { RemovalRequestWidget } from "@/components/staff/RemovalRequestWidget";
import { LeaveWidget } from "@/components/staff/LeaveWidget";
import { clearExpiredLeave } from "@/lib/leave";
import { CATEGORY_MAP } from "@/lib/categories";
import type { ReportStatus, Severity } from "@/types";
import { ReportStatus as PrismaStatus } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff Portal" };

const ACTIVE: PrismaStatus[] = [PrismaStatus.submitted, PrismaStatus.in_review, PrismaStatus.assigned];
const OVERDUE_MS = 24 * 60 * 60 * 1000;

function timeAgo(date: Date) {
  const h = Math.floor((Date.now() - date.getTime()) / 3600000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default async function StaffDashboardPage() {
  await clearExpiredLeave();

  const session = await auth();

  if (!session) redirect("/signin?callbackUrl=/staff");
  if (session.user.role === "user") redirect("/onboard");

  const isAdmin = session.user.role === "admin";
  const department = session.user.department;

  if (!isAdmin && !department) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { department: true },
    });

    if (dbUser?.department) {
      redirect("/api/auth/signout?callbackUrl=/staff");
    }

    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-sm text-center space-y-3">
          <p className="text-4xl">⚙️</p>
          <h1 className="text-xl font-bold text-gray-900">No Department Assigned</h1>
          <p className="text-sm text-gray-500">
            Your account has staff access but hasn&apos;t been assigned to a department yet.
            Ask your administrator to set your department in Staff Management.
          </p>
          <p className="text-xs text-gray-400">Signed in as <strong>{session.user.email}</strong></p>
        </div>
      </main>
    );
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [myActive, myOverdue, myResolvedThisMonth, existingRemovalRequest, leaveStatus] = await Promise.all([
    prisma.report.findMany({
      where: {
        assignedToId: isAdmin ? undefined : session.user.id,
        ...(isAdmin ? { routedTo: department ?? undefined } : {}),
        status: { in: ACTIVE },
      },
      orderBy: [{ severity: "desc" }, { assignedAt: "asc" }],
      select: {
        id: true, referenceNumber: true, category: true,
        severity: true, status: true, address: true,
        assignedAt: true, createdAt: true,
        assignedBy: { select: { name: true, email: true } },
      },
    }),
    prisma.report.count({
      where: {
        assignedToId: isAdmin ? undefined : session.user.id,
        status: { in: ACTIVE },
        assignedAt: { lte: new Date(Date.now() - OVERDUE_MS) },
      },
    }),
    prisma.report.count({
      where: {
        assignedToId: isAdmin ? undefined : session.user.id,
        status: { in: ["resolved", "closed"] as PrismaStatus[] },
        updatedAt: { gte: startOfMonth },
      },
    }),
    prisma.removalRequest.findUnique({ where: { userId: session.user.id } }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { onLeave: true, leaveTo: true },
    }),
  ]);

  const stats = [
    { label: "Active", value: myActive.length, color: "text-blue-600" },
    { label: "Overdue (>24h)", value: myOverdue, color: myOverdue > 0 ? "text-red-600" : "text-gray-800" },
    { label: "Resolved this month", value: myResolvedThisMonth, color: "text-green-600" },
  ];

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">Staff Portal</h1>
            <p className="text-xs sm:text-sm text-gray-500 truncate">
              {department ?? "All departments"} — {session.user.name}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/report/new"
              className="px-3 py-1.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              + Report
            </Link>
            {isAdmin && (
              <Link href="/admin" className="hidden sm:inline text-sm text-blue-600 hover:underline font-medium whitespace-nowrap">
                Admin →
              </Link>
            )}
            <Link href="/api/auth/signout" className="text-xs sm:text-sm text-gray-500 hover:text-gray-900 whitespace-nowrap">
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Personal stats */}
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-gray-500 leading-tight">{s.label}</p>
              <p className={`text-2xl sm:text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">
          {/* Assigned reports */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="font-semibold text-gray-900 text-base">My assigned reports</h2>
              {myActive.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                  {myActive.length}
                </span>
              )}
            </div>

            {myActive.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center">
                <p className="text-gray-400 text-sm">No active reports assigned to you.</p>
                <p className="text-gray-300 text-xs mt-1">New assignments will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myActive.map((r) => {
                  const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                  const assignedAt = r.assignedAt ? new Date(r.assignedAt) : null;
                  const isOverdue =
                    assignedAt !== null &&
                    ACTIVE.includes(r.status as PrismaStatus) &&
                    Date.now() - assignedAt.getTime() > OVERDUE_MS;

                  return (
                    <Link
                      key={r.id}
                      href={`/staff/report/${r.referenceNumber}`}
                      className={`group block bg-white rounded-2xl border p-4 hover:shadow-md transition-all ${
                        isOverdue ? "border-red-200 bg-red-50/40" : "border-gray-100 hover:border-blue-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-gray-400">{r.referenceNumber}</span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-semibold">
                              ⏰ Overdue
                            </span>
                          )}
                        </div>
                        <SeverityBadge severity={r.severity as Severity} />
                      </div>

                      <p className="text-sm font-semibold text-gray-900 mb-0.5">
                        {cat?.icon} {cat?.label ?? r.category}
                      </p>
                      <p className="text-xs text-gray-500 truncate mb-3">{r.address}</p>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <StatusBadge status={r.status as ReportStatus} />
                        <span className="text-[10px] text-gray-400">
                          {assignedAt
                            ? `Assigned ${timeAgo(assignedAt)}${r.assignedBy ? ` by ${r.assignedBy.name ?? r.assignedBy.email}` : ""}`
                            : `Submitted ${timeAgo(new Date(r.createdAt))}`}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                Activity
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </h2>
              <ActivityFeed linkPrefix="/staff/report" limit={15} />
            </div>

            {!isAdmin && (
              <LeaveWidget
                onLeave={leaveStatus?.onLeave ?? false}
                leaveTo={leaveStatus?.leaveTo?.toISOString() ?? null}
              />
            )}

            {!isAdmin && department && (
              <RemovalRequestWidget
                department={department}
                hasExisting={!!existingRemovalRequest}
              />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
