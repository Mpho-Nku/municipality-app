import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({ token: z.string().min(1) });

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return Response.json({ error: "Sign in with Google first" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success || parsed.data.token !== process.env.ADMIN_TOKEN) {
    return Response.json({ error: "Invalid admin token" }, { status: 403 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { role: "admin", department: null },
  });

  return Response.json({ ok: true });
}
