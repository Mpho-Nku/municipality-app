import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { notify } from "@/lib/notifications";

async function isAdmin(request: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(request);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const staffReq = await prisma.staffRequest.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!staffReq) return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: staffReq.userId },
      data: { role: "staff", department: staffReq.department },
    }),
    prisma.staffRequest.delete({ where: { id } }),
    // Invalidate active sessions — user gets fresh role+dept on next sign-in
    prisma.session.deleteMany({ where: { userId: staffReq.userId } }),
  ]);

  notify({
    userId: staffReq.userId,
    type: "staff_approved",
    title: "Staff access approved",
    body: `You now have staff access for ${staffReq.department}. Visit the staff portal to get started.`,
    link: "/staff",
  }).catch(console.error);

  return Response.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const staffReq = await prisma.staffRequest.findUnique({ where: { id } }).catch(() => null);

  await prisma.staffRequest.delete({ where: { id } }).catch(() => null);

  if (staffReq) {
    notify({
      userId: staffReq.userId,
      type: "staff_denied",
      title: "Staff access request declined",
      body: "Your request was reviewed. Contact your administrator for more information.",
      link: "/onboard",
    }).catch(console.error);
  }

  return Response.json({ ok: true });
}
