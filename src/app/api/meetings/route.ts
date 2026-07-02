import { prisma } from "@/lib/db";

export async function GET() {
  const meetings = await prisma.publicMeeting.findMany({
    where: { status: { not: "cancelled" } },
    orderBy: { startsAt: "asc" },
  });
  return Response.json({ meetings });
}
