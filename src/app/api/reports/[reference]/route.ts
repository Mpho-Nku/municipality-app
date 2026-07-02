import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    include: {
      reporter: true,
      statusUpdates: { orderBy: { createdAt: "asc" } },
      assignedTo: { select: { id: true, name: true, email: true, image: true, department: true } },
      assignedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (!report) {
    return Response.json({ error: "Report not found" }, { status: 404 });
  }

  // Strip PII from reporter before returning to public endpoint
  const safeReporter = report.reporter
    ? {
        wantsUpdates: report.reporter.wantsUpdates,
        anonymous: report.reporter.anonymous,
        // Only include name if not anonymous
        name: report.reporter.anonymous ? null : report.reporter.name,
      }
    : null;

  return Response.json({
    ...report,
    reporter: safeReporter,
  });
}
