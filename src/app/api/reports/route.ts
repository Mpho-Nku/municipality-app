import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { categorize } from "@/lib/categorize";
import { generateReferenceNumber } from "@/lib/reference";
import { getDepartment } from "@/lib/categories";
import { CreateReportSchema, ReportFilterSchema } from "@/lib/validations";
import { isAdminRequest } from "@/lib/auth";
import { notifyAdmins, notifyDepartment, notify } from "@/lib/notifications";
import { rateLimit, getClientIp, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(request: NextRequest) {
  // 10 reports per IP per hour
  const ip = getClientIp(request);
  const rl = rateLimit(`report:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetInMs);

  try {
    const body = await request.json();
    const parsed = CreateReportSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Server-side categorization safety net: if client sent category but
    // the description strongly suggests another, log but trust client pick.
    const suggestion = categorize(data.description);
    const category = data.category;
    const subType = data.subType ?? suggestion.subType ?? null;
    const routedTo = getDepartment(category);

    const referenceNumber = await generateReferenceNumber();

    const report = await prisma.report.create({
      data: {
        referenceNumber,
        category,
        subType,
        description: data.description,
        severity: data.severity,
        status: "submitted",
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        photoUrl: data.photoUrl ?? null,
        routedTo,
        ...(data.userId && { userId: data.userId }),
        ...(data.reporter && {
          reporter: {
            create: {
              name: data.reporter.name ?? null,
              email: data.reporter.email ?? null,
              phone: data.reporter.phone ?? null,
              wantsUpdates: data.reporter.wantsUpdates,
              anonymous: data.reporter.anonymous,
            },
          },
        }),
        statusUpdates: {
          create: {
            status: "submitted",
            note: "Report received and logged.",
          },
        },
      },
      include: { reporter: true, statusUpdates: true },
    });

    // Notify admin + department staff about new report (fire-and-forget)
    Promise.all([
      notifyAdmins({
        type: "new_report",
        title: "New report submitted",
        body: `${referenceNumber} — ${data.address}`,
        link: `/admin/report/${referenceNumber}`,
      }),
      notifyDepartment(routedTo, {
        type: "new_report",
        title: `New report for ${routedTo}`,
        body: `${referenceNumber} — ${data.address}`,
        link: `/staff/report/${referenceNumber}`,
      }),
      // Notify the resident who submitted (if signed in)
      data.userId
        ? notify({
            userId: data.userId,
            type: "report_submitted",
            title: "Report received",
            body: `Your report ${referenceNumber} has been logged and routed to ${routedTo}.`,
            link: `/report/${referenceNumber}`,
          })
        : Promise.resolve(),
    ]).catch(console.error);

    return Response.json(
      {
        referenceNumber: report.referenceNumber,
        id: report.id,
        routedTo: report.routedTo,
        isPossibleEmergency: suggestion.isPossibleEmergency,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/reports]", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  // Admin-only list endpoint
  if (!isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const parsed = ReportFilterSchema.safeParse(Object.fromEntries(searchParams));

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid filters", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { category, status, severity, page, limit } = parsed.data;
  const skip = (page - 1) * limit;

  const where = {
    ...(category && { category }),
    ...(status && { status }),
    ...(severity && { severity }),
  };

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { reporter: true, statusUpdates: { orderBy: { createdAt: "asc" } } },
    }),
    prisma.report.count({ where }),
  ]);

  return Response.json({ reports, total, page, limit });
}
