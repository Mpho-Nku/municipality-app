import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { notify, notifyAdmins } from "@/lib/notifications";
import { CommentType } from "@prisma/client";

const ESCALATION_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function POST(request: NextRequest) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  if (!isAdmin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const threshold = new Date(now.getTime() - ESCALATION_WINDOW_MS);

  // Find reports assigned but not resolved/closed for >24h,
  // and not escalated in the last 24h (to avoid spam)
  const overdueReports = await prisma.report.findMany({
    where: {
      status: { in: ["assigned", "in_review", "submitted"] },
      assignedToId: { not: null },
      assignedAt: { lte: threshold },
      OR: [
        { lastEscalatedAt: null },
        { lastEscalatedAt: { lte: threshold } },
      ],
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      assignedBy: { select: { id: true, name: true } },
    },
  });

  if (overdueReports.length === 0) {
    return Response.json({ escalated: 0, message: "No overdue reports." });
  }

  const results: string[] = [];

  for (const report of overdueReports) {
    const hoursOverdue = Math.floor(
      (now.getTime() - (report.assignedAt?.getTime() ?? now.getTime())) / 3_600_000
    );

    // Create an escalation comment as a system record
    await prisma.comment.create({
      data: {
        reportId: report.id,
        userId: null,
        body: `⏰ Automatic escalation: this report has been assigned for ${hoursOverdue}h without resolution. The assigned staff member has been notified.`,
        type: CommentType.escalation,
      },
    });

    // Notify the assigned staff member
    if (report.assignedTo) {
      await notify({
        userId: report.assignedTo.id,
        type: "escalation",
        title: `⏰ Overdue: ${report.referenceNumber}`,
        body: `This report has been assigned to you for ${hoursOverdue}h and is not yet resolved. Please update the status or request re-assignment.`,
        link: `/staff/report/${report.referenceNumber}`,
      });
    }

    // Notify admins
    await notifyAdmins({
      type: "escalation",
      title: `Overdue report: ${report.referenceNumber}`,
      body: `Assigned ${hoursOverdue}h ago to ${report.assignedTo?.name ?? "staff"} — still open.`,
      link: `/admin/report/${report.referenceNumber}`,
    });

    // Mark escalated so we don't spam again for 24h
    await prisma.report.update({
      where: { id: report.id },
      data: { lastEscalatedAt: now },
    });

    results.push(report.referenceNumber);
  }

  return Response.json({
    escalated: results.length,
    reports: results,
    message: `Escalated ${results.length} overdue report(s).`,
  });
}

// GET — dry-run: returns overdue reports without sending notifications
export async function GET(request: NextRequest) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  if (!isAdmin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const threshold = new Date(Date.now() - ESCALATION_WINDOW_MS);

  const overdueReports = await prisma.report.findMany({
    where: {
      status: { in: ["assigned", "in_review", "submitted"] },
      assignedToId: { not: null },
      assignedAt: { lte: threshold },
    },
    select: {
      referenceNumber: true,
      status: true,
      assignedAt: true,
      lastEscalatedAt: true,
      routedTo: true,
      address: true,
      assignedTo: { select: { name: true, email: true } },
    },
    orderBy: { assignedAt: "asc" },
  });

  return Response.json(
    overdueReports.map((r) => ({
      reference: r.referenceNumber,
      status: r.status,
      address: r.address,
      department: r.routedTo,
      assignedTo: r.assignedTo?.name ?? r.assignedTo?.email ?? null,
      assignedAt: r.assignedAt,
      hoursOverdue: Math.floor((Date.now() - (r.assignedAt?.getTime() ?? 0)) / 3_600_000),
      lastEscalatedAt: r.lastEscalatedAt,
    }))
  );
}
