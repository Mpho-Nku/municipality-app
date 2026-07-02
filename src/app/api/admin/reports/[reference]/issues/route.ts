import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";

const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  assignedToId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
});

async function getCallerInfo(request: NextRequest) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(request);
  return { isAdmin, userId: session?.user.id ?? null };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { isAdmin } = await getCallerInfo(request);
  if (!isAdmin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { reference } = await params;
  const report = await prisma.report.findUnique({ where: { referenceNumber: reference }, select: { id: true } });
  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  const issues = await prisma.issue.findMany({
    where: { reportId: report.id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, image: true } },
      createdBy:  { select: { id: true, name: true, email: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  return Response.json({ issues });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { isAdmin, userId } = await getCallerInfo(request);
  if (!isAdmin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { reference } = await params;
  const report = await prisma.report.findUnique({ where: { referenceNumber: reference }, select: { id: true } });
  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const { title, priority, assignedToId, dueDate } = parsed.data;

  const issue = await prisma.issue.create({
    data: {
      reportId:    report.id,
      title,
      priority,
      assignedToId: assignedToId ?? null,
      dueDate:      dueDate ? new Date(dueDate) : null,
      createdById:  userId,
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, image: true } },
      createdBy:  { select: { id: true, name: true, email: true } },
    },
  });

  return Response.json({ issue }, { status: 201 });
}
