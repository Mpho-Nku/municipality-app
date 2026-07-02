import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { notifyAdmins } from "@/lib/notifications";

const Schema = z.object({
  department: z.string().min(1).max(100),
  message: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }
  if (session.user.role !== "user") {
    return Response.json({ error: "Already has a role assigned" }, { status: 409 });
  }

  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const req = await prisma.staffRequest.upsert({
    where: { userId: session.user.id },
    update: { department: parsed.data.department, message: parsed.data.message ?? null },
    create: {
      userId: session.user.id,
      department: parsed.data.department,
      message: parsed.data.message ?? null,
    },
  });

  notifyAdmins({
    type: "staff_request",
    title: "New staff access request",
    body: `${session.user.name ?? session.user.email} requested access to ${parsed.data.department}.`,
    link: "/admin/staff",
  }).catch(console.error);

  return Response.json({ id: req.id }, { status: 201 });
}
