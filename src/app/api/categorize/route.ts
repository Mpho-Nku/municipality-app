import { NextRequest } from "next/server";
import { categorize } from "@/lib/categorize";
import { z } from "zod";

const Schema = z.object({ description: z.string().max(2000) });

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = Schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = categorize(parsed.data.description);
  return Response.json(result);
}
