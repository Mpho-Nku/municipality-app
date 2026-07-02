import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { ReportStatus } from "@prisma/client";

const ACTIVE_STATUSES: ReportStatus[] = [
  ReportStatus.submitted,
  ReportStatus.in_review,
  ReportStatus.assigned,
];

export async function GET(request: NextRequest) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  if (!isAdmin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const staff = await prisma.user.findMany({
    where: { role: { in: ["staff", "admin"] } },
    orderBy: [{ department: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      department: true,
      skills: true,
      onLeave: true,
      assignedReports: {
        where: { status: { in: ACTIVE_STATUSES } },
        select: { id: true, referenceNumber: true, status: true, severity: true, routedTo: true },
      },
    },
  });

  return Response.json(
    staff.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      role: u.role,
      department: u.department,
      skills: u.skills,
      onLeave: u.onLeave,
      activeCount: u.assignedReports.length,
      status: u.assignedReports.length === 0 ? "available" : "scheduled",
      activeReports: u.assignedReports,
    }))
  );
}
