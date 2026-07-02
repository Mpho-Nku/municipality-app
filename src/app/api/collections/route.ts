import { prisma } from "@/lib/db";

// Public — no auth required
export async function GET() {
  const collections = await prisma.garbageCollection.findMany({
    where: {
      scheduledDate: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // last 7 days + future
      status: { not: "deleted" },
    },
    orderBy: { scheduledDate: "asc" },
  });
  return Response.json(collections);
}
