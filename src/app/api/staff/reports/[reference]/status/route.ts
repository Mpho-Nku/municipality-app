import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { StatusUpdateSchema } from "@/lib/validations";
import { notify, notifyAdmins } from "@/lib/notifications";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const session = await auth();
  if (!session || (session.user.role !== "staff" && session.user.role !== "admin")) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    select: { id: true, routedTo: true, userId: true, assignedToId: true },
  });

  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  // Staff may only update reports explicitly assigned to them
  if (session.user.role === "staff" && report.assignedToId !== session.user.id) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = StatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const { status, note } = parsed.data;

  const [updatedReport] = await prisma.$transaction([
    prisma.report.update({
      where: { id: report.id },
      data: { status },
    }),
    prisma.statusUpdate.create({
      data: { reportId: report.id, status, note: note ?? null },
    }),
  ]);

  const noteText = note ? ` — ${note}` : "";
  Promise.all([
    // Notify resident
    report.userId
      ? notify({
          userId: report.userId,
          type: "status_update",
          title: `Report ${reference} updated`,
          body: `Status changed to "${status}" by ${report.routedTo}${noteText}.`,
          link: `/report/${reference}`,
        })
      : Promise.resolve(),
    // Notify admins when staff resolves/closes
    status === "resolved" || status === "closed"
      ? notifyAdmins({
          type: "report_resolved",
          title: `Report ${reference} ${status}`,
          body: `Resolved by ${session.user.name ?? session.user.email} (${report.routedTo})${noteText}.`,
          link: `/admin/report/${reference}`,
        })
      : Promise.resolve(),
  ]).catch(console.error);

  return Response.json({ status: updatedReport.status });
}
