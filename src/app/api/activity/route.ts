import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { isAdminRequest } from "@/lib/auth";
import type { ActivityEvent } from "@/lib/store/activitySlice";

export async function GET(request: NextRequest) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  const isStaff = session?.user.role === "staff";

  if (!session && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Scope: admins see all, staff see their department, residents see their own reports
  const departmentFilter = isStaff ? { routedTo: session!.user.department! } : {};
  const userFilter =
    !isAdmin && !isStaff ? { userId: session!.user.id } : {};

  const [reports, statusUpdates] = await Promise.all([
    // Recent new reports
    prisma.report.findMany({
      where: { ...departmentFilter, ...userFilter },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        referenceNumber: true,
        address: true,
        category: true,
        createdAt: true,
        user: { select: { name: true } },
        assignedTo: { select: { name: true } },
        assignedBy: { select: { name: true } },
        assignedAt: true,
      },
    }),
    // Recent status changes
    prisma.statusUpdate.findMany({
      where: {
        report: { ...departmentFilter, ...userFilter },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        status: true,
        note: true,
        createdAt: true,
        report: {
          select: {
            referenceNumber: true,
            address: true,
          },
        },
      },
    }),
  ]);

  const events: ActivityEvent[] = [];

  // New report events
  for (const r of reports) {
    events.push({
      id: `report-${r.id}`,
      reportReference: r.referenceNumber,
      reportAddress: r.address,
      type: "new_report",
      description: `New report submitted: ${r.category}`,
      actor: r.user?.name ?? null,
      createdAt: r.createdAt.toISOString(),
    });

    // Assignment events derived from assignedAt
    if (r.assignedAt && r.assignedTo) {
      events.push({
        id: `assign-${r.id}`,
        reportReference: r.referenceNumber,
        reportAddress: r.address,
        type: "assignment",
        description: `Assigned to ${r.assignedTo.name ?? "staff"}`,
        actor: r.assignedBy?.name ?? null,
        createdAt: r.assignedAt.toISOString(),
      });
    }
  }

  // Status change events
  for (const su of statusUpdates) {
    events.push({
      id: `status-${su.id}`,
      reportReference: su.report.referenceNumber,
      reportAddress: su.report.address,
      type: "status_change",
      description: `Status changed to ${su.status.replace("_", " ")}${su.note ? `: ${su.note}` : ""}`,
      actor: null,
      createdAt: su.createdAt.toISOString(),
    });
  }

  // Sort descending by date
  events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return Response.json(events.slice(0, 40));
}
