import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";

const UpdateSchema = z.object({
  title:           z.string().min(1).max(200).optional(),
  type:            z.string().optional(),
  description:     z.string().min(1).max(3000).optional(),
  location:        z.string().max(300).optional().nullable(),
  virtualLink:     z.string().url().optional().nullable().or(z.literal("")),
  agenda:          z.string().max(5000).optional().nullable(),
  startsAt:        z.string().optional(),
  durationMinutes: z.number().int().positive().optional().nullable(),
  status:          z.enum(["upcoming", "cancelled", "completed"]).optional(),
});

async function isAdmin(req: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(req);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.startsAt) data.startsAt = new Date(parsed.data.startsAt);
  if ("virtualLink" in parsed.data) data.virtualLink = parsed.data.virtualLink || null;

  try {
    const meeting = await prisma.publicMeeting.update({ where: { id }, data });
    return Response.json({ meeting });
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await prisma.publicMeeting.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}
