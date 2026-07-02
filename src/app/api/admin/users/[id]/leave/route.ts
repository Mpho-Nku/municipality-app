import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function isAdmin(req: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(req);
}

// Admin sets leave for any staff member
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { leaveTo } = await req.json().catch(() => ({})) as { leaveTo?: string | null };

  await prisma.user.update({
    where: { id },
    data: {
      onLeave: true,
      leaveFrom: new Date(),
      leaveTo: leaveTo ? new Date(leaveTo) : null,
    },
  });
  return Response.json({ ok: true });
}

// Admin clears leave for a staff member
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(req))) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.user.update({
    where: { id },
    data: { onLeave: false, leaveFrom: null, leaveTo: null },
  });
  return Response.json({ ok: true });
}
