import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";

const Schema = z.object({
  title:           z.string().min(1).max(200),
  type:            z.string().default("council_meeting"),
  description:     z.string().min(1).max(3000),
  location:        z.string().max(300).optional().nullable(),
  virtualLink:     z.string().url().optional().nullable().or(z.literal("")),
  agenda:          z.string().max(5000).optional().nullable(),
  startsAt:        z.string(),
  durationMinutes: z.number().int().positive().optional().nullable(),
});

async function isAdmin(req: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(req);
}

export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const meetings = await prisma.publicMeeting.findMany({
    orderBy: { startsAt: "asc" },
  });
  return Response.json({ meetings });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin(request))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const { virtualLink, ...rest } = parsed.data;
  const meeting = await prisma.publicMeeting.create({
    data: {
      ...rest,
      startsAt: new Date(rest.startsAt),
      virtualLink: virtualLink || null,
    },
  });
  return Response.json({ meeting }, { status: 201 });
}
