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
  status: z.enum(["scheduled", "cancelled", "completed"]).optional(),
  note: z.string().max(500).nullable().optional(),
  truckId: z.string().max(50).nullable().optional(),
  scheduledDate: z.string().datetime().optional(),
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

  const existing = await prisma.garbageCollection.findUnique({ where: { id } });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.garbageCollection.update({
    where: { id },
    data: {
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.note !== undefined && { note: parsed.data.note }),
      ...(parsed.data.truckId !== undefined && { truckId: parsed.data.truckId }),
      ...(parsed.data.scheduledDate !== undefined && { scheduledDate: new Date(parsed.data.scheduledDate) }),
    },
  });

  const dateStr = updated.scheduledDate.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" });

  // Notify residents when something material changes
  if (parsed.data.status === "cancelled") {
    notifyAllResidents({
      type: "garbage_collection_cancelled",
      title: `🗑 Collection cancelled — ${updated.area}`,
      body: `The garbage collection scheduled for ${dateStr} in ${updated.area} has been cancelled${updated.note ? `. ${updated.note}` : ""}.`,
      link: "/collections",
    }).catch(console.error);
  } else if (parsed.data.status === "scheduled" && existing.status === "cancelled") {
    notifyAllResidents({
      type: "garbage_collection",
      title: `🗑 Collection rescheduled — ${updated.area}`,
      body: `Good news — the ${updated.area} collection is back on for ${dateStr}${updated.note ? `. ${updated.note}` : ""}.`,
      link: "/collections",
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
  await prisma.garbageCollection.delete({ where: { id } }).catch(() => null);
  return Response.json({ ok: true });
}
