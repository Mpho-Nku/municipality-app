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

const ICONS: Record<string, string> = {
  water_outage: "💧",
  load_shedding: "⚡",
  road_closure: "🚧",
  maintenance: "🔧",
  general: "📢",
};

const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(2000),
  type: z.enum(["water_outage", "load_shedding", "road_closure", "maintenance", "general"]),
  area: z.string().max(100).optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const announcements = await prisma.serviceAnnouncement.findMany({
    orderBy: { createdAt: "desc" },
  });
  return Response.json(announcements);
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const { title, body: text, type, area, startsAt, endsAt } = parsed.data;

  const announcement = await prisma.serviceAnnouncement.create({
    data: {
      title,
      body: text,
      type,
      area: area ?? null,
      startsAt: startsAt ? new Date(startsAt) : new Date(),
      endsAt: endsAt ? new Date(endsAt) : null,
    },
  });

  const icon = ICONS[type] ?? "📢";
  const areaNote = area ? ` — ${area}` : "";

  notifyAllResidents({
    type: "announcement",
    title: `${icon} ${title}${areaNote}`,
    body: text.slice(0, 160),
    link: "/announcements",
  }).catch(console.error);

  return Response.json(announcement, { status: 201 });
}
