import { prisma } from "@/lib/db";

export async function GET() {
  const announcements = await prisma.serviceAnnouncement.findMany({
    where: { status: "active" },
    orderBy: { startsAt: "desc" },
  });
  return Response.json(announcements, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
