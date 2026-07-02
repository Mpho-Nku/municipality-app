import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { notify } from "@/lib/notifications";

async function isAdmin(request: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(request);
}

// Approve: demote to user, clear department, invalidate sessions
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const removalReq = await prisma.removalRequest.findUnique({
    where: { id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  if (!removalReq) return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: removalReq.userId },
      data: { role: "user", department: null },
    }),
    prisma.removalRequest.delete({ where: { id } }),
    prisma.session.deleteMany({ where: { userId: removalReq.userId } }),
  ]);

  notify({
    userId: removalReq.userId,
    type: "general",
    title: "Department removal approved",
    body: `You have been removed from ${removalReq.department}. Your account is now a standard resident account.`,
    link: "/",
  }).catch(console.error);

  return Response.json({ ok: true });
}

// Deny: delete the request, staff stays in department
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const removalReq = await prisma.removalRequest.findUnique({ where: { id } }).catch(() => null);
  await prisma.removalRequest.delete({ where: { id } }).catch(() => null);

  if (removalReq) {
    notify({
      userId: removalReq.userId,
      type: "general",
      title: "Removal request declined",
      body: "Your request to leave your department was reviewed and declined. Speak to your administrator for details.",
      link: "/staff",
    }).catch(console.error);
  }

  return Response.json({ ok: true });
}
