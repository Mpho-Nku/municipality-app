import { NextRequest } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// In production with Supabase Storage, replace this handler with a Supabase upload.
// In local/SQLite mode, photos are saved to public/uploads/ and served statically.

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB (client already resized to 1280px JPEG)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return Response.json({ error: "Only image files are accepted" }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return Response.json({ error: "File too large" }, { status: 413 });
    }

    // Supabase Storage path (used when SUPABASE_URL + SUPABASE_SERVICE_KEY are set)
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
      const ext = file.type === "image/png" ? "png" : "jpg";
      const filename = `${randomUUID()}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const res = await fetch(
        `${process.env.SUPABASE_URL}/storage/v1/object/city-report-photos/${filename}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
            "Content-Type": file.type,
            "x-upsert": "false",
          },
          body: buffer,
        }
      );

      if (!res.ok) {
        console.error("[upload] Supabase error", await res.text());
        return Response.json({ error: "Photo upload failed" }, { status: 500 });
      }

      const url = `${process.env.SUPABASE_URL}/storage/v1/object/public/city-report-photos/${filename}`;
      return Response.json({ url });
    }

    // Local disk fallback (dev / self-hosted mode)
    const ext = file.type === "image/png" ? "png" : "jpg";
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await writeFile(path.join(uploadDir, filename), buffer);
    const url = `/uploads/${filename}`;

    return Response.json({ url });
  } catch (err) {
    console.error("[POST /api/upload]", err);
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
