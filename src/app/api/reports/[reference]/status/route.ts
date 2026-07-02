import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { StatusUpdateSchema } from "@/lib/validations";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { notify } from "@/lib/notifications";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  if (!isAdmin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
  });

  if (!report) {
    return Response.json({ error: "Report not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = StatusUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { status, note } = parsed.data;

  const [update] = await prisma.$transaction([
    prisma.statusUpdate.create({
      data: { reportId: report.id, status, note: note ?? null },
    }),
    prisma.report.update({
      where: { id: report.id },
      data: { status },
    }),
  ]);

  // Notify the resident who submitted the report
  if (report.userId) {
    notify({
      userId: report.userId,
      type: "status_update",
      title: `Report ${reference} updated`,
      body: `Status changed to "${status}"${note ? ` — ${note}` : ""}.`,
      link: `/report/${reference}`,
    }).catch(console.error);
  }

  return Response.json(update, { status: 201 });
}
