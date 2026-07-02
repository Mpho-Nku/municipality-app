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

const CreateSchema = z.object({
  area: z.string().min(1).max(100),
  scheduledDate: z.string().datetime(),
  note: z.string().max(500).optional(),
  truckId: z.string().max(50).optional(),
});

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const collections = await prisma.garbageCollection.findMany({
    orderBy: { scheduledDate: "asc" },
  });
  return Response.json(collections);
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const { area, scheduledDate, note, truckId } = parsed.data;
  const date = new Date(scheduledDate);

  const collection = await prisma.garbageCollection.create({
    data: { area, scheduledDate: date, note, truckId },
  });

  const dateStr = date.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" });

  notifyAllResidents({
    type: "garbage_collection",
    title: `🗑 Garbage collection scheduled — ${area}`,
    body: `Collection is scheduled for ${dateStr}${note ? `. ${note}` : ""}. Please have your bins out the night before.`,
    link: "/collections",
  }).catch(console.error);

  return Response.json(collection, { status: 201 });
}
