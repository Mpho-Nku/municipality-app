import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { ReportStatus, Severity } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session || (session.user.role !== "staff" && session.user.role !== "admin")) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const department = session.user.department;
  if (!department) {
    return Response.json({ error: "No department assigned" }, { status: 403 });
  }

  const reports = await prisma.report.findMany({
    where: { assignedToId: session.user.id },
    orderBy: [{ severity: "desc" }, { createdAt: "asc" }],
    include: { reporter: true },
  });

  type RawReport = {
    id: string; referenceNumber: string; category: string; subType: string | null;
    description: string; severity: string; status: string; latitude: number; longitude: number;
    address: string; photoUrl: string | null; routedTo: string; createdAt: Date; updatedAt: Date;
  };

  const serialized = (reports as RawReport[]).map((r) => ({
    ...r,
    severity: r.severity as Severity,
    status: r.status as ReportStatus,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return Response.json({ reports: serialized, department });
}
