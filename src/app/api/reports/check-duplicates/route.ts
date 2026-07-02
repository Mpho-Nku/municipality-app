import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { boundingBox, findDuplicates } from "@/lib/dedup";

const Schema = z.object({
  category: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  description: z.string().min(1),
});

// Search radius for the DB pre-filter — cast a wide net, then score precisely
const SEARCH_RADIUS_M = 500;
// Only check reports submitted in the last 30 days
const WINDOW_DAYS = 30;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const { category, latitude, longitude, description } = parsed.data;

  const box = boundingBox(latitude, longitude, SEARCH_RADIUS_M);
  const cutoff = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const candidates = await prisma.report.findMany({
    where: {
      status: { notIn: ["resolved", "closed"] },
      createdAt: { gte: cutoff },
      latitude: { gte: box.minLat, lte: box.maxLat },
      longitude: { gte: box.minLon, lte: box.maxLon },
    },
    select: {
      referenceNumber: true,
      category: true,
      latitude: true,
      longitude: true,
      address: true,
      description: true,
      status: true,
      createdAt: true,
    },
  });

  const pool = candidates.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));

  const duplicates = findDuplicates({ category, latitude, longitude, description }, pool, { limit: 3 });

  return Response.json({ duplicates });
}
