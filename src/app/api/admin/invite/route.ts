import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { z } from "zod";
import { isAdminRequest } from "@/lib/auth";

const Schema = z.object({
  email: z.string().email(),
  role: z.enum(["staff", "admin"]).default("staff"),
  department: z.string().min(1).max(100).optional(),
  note: z.string().max(500).optional(),
  expiresInDays: z.number().int().min(1).max(30).optional(),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "admin" && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { email, role, department, note, expiresInDays } = parsed.data;

  if (role === "staff" && !department) {
    return Response.json({ error: "Department is required for staff invites" }, { status: 400 });
  }

  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 86400000)
    : null;

  // Check if user already exists with a non-user role
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { role: true, name: true },
  });
  if (existing && existing.role !== "user") {
    return Response.json(
      { error: `${existing.name ?? email} already has ${existing.role} access.` },
      { status: 409 }
    );
  }

  const invite = await prisma.staffInvite.upsert({
    where: { email },
    update: { role, department: department ?? null, note: note ?? null, expiresAt, usedAt: null, usedById: null },
    create: { email, role, department: department ?? null, note: note ?? null, expiresAt },
  });

  // If user already exists as 'user', upgrade them immediately
  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { role, department: department ?? null },
    });
    await prisma.staffInvite.update({
      where: { id: invite.id },
      data: { usedAt: new Date(), usedById: existing ? undefined : null },
    });
    return Response.json({ status: "activated", invite });
  }

  return Response.json({ status: "pending", invite }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "admin" && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const invites = await prisma.staffInvite.findMany({
    orderBy: { createdAt: "desc" },
  });

  return Response.json(invites);
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (session?.user.role !== "admin" && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await request.json();
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  await prisma.staffInvite.delete({ where: { id } });
  return Response.json({ ok: true });
}
