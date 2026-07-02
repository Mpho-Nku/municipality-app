import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";
import { notify } from "@/lib/notifications";

const Schema = z.object({
  assignedToId: z.string().nullable(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const session = await auth();
  const adminSession = session?.user.role === "admin";
  if (!adminSession && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const assignerId = adminSession ? session!.user.id : null;

  const { reference } = await params;
  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const report = await prisma.report.findUnique({ where: { referenceNumber: reference } });
  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.report.update({
    where: { id: report.id },
    data: {
      assignedToId: parsed.data.assignedToId,
      assignedById: parsed.data.assignedToId ? assignerId : null,
      assignedAt: parsed.data.assignedToId ? new Date() : null,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, image: true, department: true } },
      assignedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (updated.assignedTo) {
    notify({
      userId: updated.assignedTo.id,
      type: "assigned",
      title: "Report assigned to you",
      body: `${reference}${session?.user.name ? ` — assigned by ${session.user.name}` : ""}.`,
      link: `/staff/report/${reference}`,
    }).catch(console.error);
  }

  return Response.json({
    assignedTo: updated.assignedTo,
    assignedBy: updated.assignedBy,
    assignedAt: updated.assignedAt,
  });
}
