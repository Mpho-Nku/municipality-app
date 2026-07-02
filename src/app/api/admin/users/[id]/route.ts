import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminRequest } from "@/lib/auth";
import { auth } from "@/auth";
import { z } from "zod";
import { serializeSkills } from "@/lib/skills";

const PatchSchema = z.object({
  role: z.enum(["user", "staff", "admin"]),
  department: z.string().max(100).nullable(),
  skills: z.array(z.string()).optional(),
});

async function isAdmin(request: NextRequest) {
  const session = await auth();
  return session?.user.role === "admin" || isAdminRequest(request);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = PatchSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      role: parsed.data.role,
      department: parsed.data.department,
      ...(parsed.data.skills !== undefined && {
        skills: serializeSkills(parsed.data.skills),
      }),
    },
    select: { id: true, name: true, email: true, role: true, department: true, skills: true },
  });

  // Invalidate all active sessions so the user gets a fresh session with updated role/dept
  await prisma.session.deleteMany({ where: { userId: id } });

  return Response.json(user);
}
