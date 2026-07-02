import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { isAdminRequest } from "@/lib/auth";
import { z } from "zod";
import { notifyAdmins, notify } from "@/lib/notifications";
import { CommentType } from "@prisma/client";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/ratelimit";

const PostSchema = z.object({
  body: z.string().min(1).max(2000),
  type: z.enum(["comment", "escalation", "reassignment_request"]).default("comment"),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    select: { id: true },
  });
  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  const session = await auth();
  const isStaffOrAdmin =
    session?.user.role === "admin" ||
    session?.user.role === "staff" ||
    isAdminRequest(request);

  // Residents only see plain comments — not internal escalation or
  // reassignment-request records which are operational-only.
  const comments = await prisma.comment.findMany({
    where: {
      reportId: report.id,
      ...(isStaffOrAdmin ? {} : { type: "comment" }),
    },
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { id: true, name: true, email: true, image: true, role: true } },
    },
  });

  return Response.json(comments);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  // 20 comments per user/IP per hour
  const session = await auth();
  const adminCookie = isAdminRequest(request);
  if (!session && !adminCookie) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitKey = session?.user.id
    ? `comment:user:${session.user.id}`
    : `comment:ip:${getClientIp(request)}`;
  const rl = rateLimit(rateLimitKey, 20, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetInMs);

  const { reference } = await params;
  const body = await request.json();
  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    select: { id: true, assignedToId: true, userId: true },
  });
  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  // Residents may only comment on their own reports
  if (session?.user.role === "user" && report.userId !== session.user.id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Staff may only comment on reports assigned to them
  if (session?.user.role === "staff" && report.assignedToId !== session.user.id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Residents can only post plain comments (not reassignment requests)
  const commentType = session?.user.role === "user" ? "comment" : parsed.data.type;

  const comment = await prisma.comment.create({
    data: {
      reportId: report.id,
      userId: session?.user.id ?? null,
      body: parsed.data.body,
      type: commentType as CommentType,
    },
    include: {
      user: { select: { id: true, name: true, email: true, image: true, role: true } },
    },
  });

  // Re-assignment request → notify all admins immediately
  if (commentType === "reassignment_request") {
    notifyAdmins({
      type: "reassignment_request",
      title: "Re-assignment requested",
      body: `${session?.user.name ?? "Staff"} requested re-assignment on ${reference}: "${parsed.data.body.slice(0, 80)}"`,
      link: `/admin/report/${reference}`,
    }).catch(console.error);
  }

  // Resident comment → notify admins + assigned staff member
  if (commentType === "comment" && session?.user.role === "user") {
    notifyAdmins({
      type: "resident_update",
      title: `Resident update on ${reference}`,
      body: `${session.user.name ?? session.user.email}: "${parsed.data.body.slice(0, 80)}"`,
      link: `/admin/report/${reference}`,
    }).catch(console.error);

    if (report.assignedToId) {
      notify({
        userId: report.assignedToId,
        type: "resident_update",
        title: `Resident added an update — ${reference}`,
        body: parsed.data.body.slice(0, 120),
        link: `/staff/report/${reference}`,
      }).catch(console.error);
    }
  }

  // Staff comment → notify admins + the resident
  if (commentType === "comment" && session?.user.role === "staff") {
    notifyAdmins({
      type: "comment",
      title: `New comment on ${reference}`,
      body: `${session.user.name ?? session.user.email}: "${parsed.data.body.slice(0, 80)}"`,
      link: `/admin/report/${reference}`,
    }).catch(console.error);

    if (report.userId && report.userId !== session.user.id) {
      notify({
        userId: report.userId,
        type: "comment",
        title: `Update on your report ${reference}`,
        body: parsed.data.body.slice(0, 120),
        link: `/report/${reference}`,
      }).catch(console.error);
    }
  }

  return Response.json(comment, { status: 201 });
}
