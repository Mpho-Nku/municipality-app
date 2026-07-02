import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { boundingBox, findDuplicates } from "@/lib/dedup";

const SEARCH_RADIUS_M = 500;
const WINDOW_DAYS = 30;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const session = await auth();
  const isAdmin = session?.user.role === "admin" || isAdminRequest(req);
  if (!isAdmin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    select: { id: true, category: true, latitude: true, longitude: true, description: true, createdAt: true },
  });

  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  const box = boundingBox(report.latitude, report.longitude, SEARCH_RADIUS_M);
  const cutoff = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const candidates = await prisma.report.findMany({
    where: {
      id: { not: report.id },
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

  const pool = candidates.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));

  const duplicates = findDuplicates(
    {
      category: report.category,
      latitude: report.latitude,
      longitude: report.longitude,
      description: report.description,
    },
    pool,
    { limit: 5 }
  );

  return Response.json({ duplicates });
}
