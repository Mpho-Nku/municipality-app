import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";

const UpdateSchema = z.object({
  status:       z.enum(["open", "in_progress", "done"]).optional(),
  priority:     z.enum(["low", "medium", "high"]).optional(),
  title:        z.string().min(1).max(200).optional(),
  assignedToId: z.string().nullable().optional(),
  dueDate:      z.string().nullable().optional(),
});

async function isAdmin(request: NextRequest): Promise<boolean> {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(request);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string; id: string }> }
) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (parsed.data.status !== undefined)       data.status       = parsed.data.status;
  if (parsed.data.priority !== undefined)     data.priority     = parsed.data.priority;
  if (parsed.data.title !== undefined)        data.title        = parsed.data.title;
  if ("assignedToId" in parsed.data)         data.assignedToId = parsed.data.assignedToId ?? null;
  if ("dueDate" in parsed.data)              data.dueDate      = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;

  try {
    const issue = await prisma.issue.update({
      where: { id },
      data,
      include: {
        assignedTo: { select: { id: true, name: true, email: true, image: true } },
        createdBy:  { select: { id: true, name: true, email: true } },
      },
    });
    return Response.json({ issue });
  } catch {
    return Response.json({ error: "Issue not found" }, { status: 404 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string; id: string }> }
) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await prisma.issue.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Issue not found" }, { status: 404 });
  }
}
