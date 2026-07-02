import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

// Staff sets their own leave status
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "user") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { leaveTo } = await req.json().catch(() => ({})) as { leaveTo?: string | null };

  const data = {
    onLeave: true,
    leaveFrom: new Date(),
    leaveTo: leaveTo ? new Date(leaveTo) : null,
  };

  await prisma.user.update({ where: { id: session.user.id }, data });
  return Response.json({ ok: true });
}

// Staff clears their own leave
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "user") return Response.json({ error: "Forbidden" }, { status: 403 });

  await prisma.user.update({
    where: { id: session.user.id },
    data: { onLeave: false, leaveFrom: null, leaveTo: null },
  });
  return Response.json({ ok: true });
}
