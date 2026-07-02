import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAllResidents } from "@/lib/notifications";
import { z } from "zod";

async function isAdmin(req: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(req);
}

const PatchSchema = z.object({
  status: z.enum(["active", "resolved"]).optional(),
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(1).max(2000).optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const existing = await prisma.serviceAnnouncement.findUnique({ where: { id } });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.serviceAnnouncement.update({
    where: { id },
    data: {
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.title !== undefined && { title: parsed.data.title }),
      ...(parsed.data.body !== undefined && { body: parsed.data.body }),
      ...(parsed.data.endsAt !== undefined && { endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }),
    },
  });

  if (parsed.data.status === "resolved" && existing.status === "active") {
    notifyAllResidents({
      type: "announcement_resolved",
      title: `✅ Resolved: ${updated.title}`,
      body: "This service issue has been resolved. Thank you for your patience.",
      link: "/announcements",
    }).catch(console.error);
  }

  return Response.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.serviceAnnouncement.delete({ where: { id } }).catch(() => null);
  return Response.json({ ok: true });
}
