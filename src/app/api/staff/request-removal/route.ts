import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "user") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { reason } = await req.json().catch(() => ({ reason: "" })) as { reason?: string };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { department: true },
  });

  if (!user?.department) {
    return Response.json({ error: "You are not assigned to a department." }, { status: 400 });
  }

  // Upsert: replace any prior request
  const request = await prisma.removalRequest.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, department: user.department, reason: reason || null },
    update: { department: user.department, reason: reason || null, createdAt: new Date() },
  });

  return Response.json({ ok: true, id: request.id });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.removalRequest.deleteMany({ where: { userId: session.user.id } });
  return Response.json({ ok: true });
}
