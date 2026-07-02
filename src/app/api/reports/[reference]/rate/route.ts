import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { z } from "zod";

const Schema = z.object({
  rating: z.number().int().min(1).max(5),
  ratingComment: z.string().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const session = await auth();
  const { reference } = await params;

  const report = await prisma.report.findUnique({
    where: { referenceNumber: reference },
    select: {
      id: true,
      userId: true,
      status: true,
      rating: true,
      ratedAt: true,
    },
  });

  if (!report) return Response.json({ error: "Not found" }, { status: 404 });

  // Only resolved or closed reports can be rated
  if (!["resolved", "closed"].includes(report.status)) {
    return Response.json(
      { error: "Report must be resolved or closed before rating." },
      { status: 422 }
    );
  }

  // Already rated
  if (report.ratedAt) {
    return Response.json({ error: "Already rated." }, { status: 409 });
  }

  // Auth: logged-in submitter, OR anonymous (userId is null — anyone with reference can rate)
  const isOwner =
    report.userId === null || session?.user.id === report.userId;

  if (!isOwner) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid rating" }, { status: 400 });
  }

  const updated = await prisma.report.update({
    where: { id: report.id },
    data: {
      rating: parsed.data.rating,
      ratingComment: parsed.data.ratingComment ?? null,
      ratedAt: new Date(),
    },
    select: { rating: true, ratingComment: true, ratedAt: true },
  });

  return Response.json(updated);
}
