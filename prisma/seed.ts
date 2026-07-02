import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clear existing seed data
  await prisma.statusUpdate.deleteMany();
  await prisma.reporter.deleteMany();
  await prisma.report.deleteMany();

  const seeds = [
    {
      referenceNumber: "CR-2026-000001",
      category: "roads_sidewalks",
      subType: "pothole",
      description: "Large pothole approximately 60 cm wide on the southbound lane near the school crossing. Has been getting worse after the rain.",
      severity: "high" as const,
      status: "assigned" as const,
      latitude: -26.2041,
      longitude: 28.0473,
      address: "Corner of Main Rd and Oak Ave",
      routedTo: "Public Works",
      reporter: { name: "Thabo Nkosi", email: "thabo@example.com", wantsUpdates: true, anonymous: false },
      updates: [
        { status: "submitted" as const, note: "Report received and logged." },
        { status: "in_review" as const, note: "Crew dispatched for inspection." },
        { status: "assigned" as const, note: "Scheduled for repair on 2026-06-25." },
      ],
    },
    {
      referenceNumber: "CR-2026-000002",
      category: "street_lighting",
      subType: "light_out",
      description: "Streetlight on the corner has been out for 3 weeks. Area is very dark at night, feels unsafe.",
      severity: "medium" as const,
      status: "in_review" as const,
      latitude: -26.2100,
      longitude: 28.0400,
      address: "Bree St near the taxi rank",
      routedTo: "Traffic & Utilities",
      reporter: null,
      updates: [
        { status: "submitted" as const, note: "Report received and logged." },
        { status: "in_review" as const, note: "Sent to utilities team for inspection." },
      ],
    },
    {
      referenceNumber: "CR-2026-000003",
      category: "waste_sanitation",
      subType: "illegal_dumping",
      description: "Illegal dumping of building rubble and household waste behind the community centre. Been there for 2 months.",
      severity: "medium" as const,
      status: "submitted" as const,
      latitude: -26.1980,
      longitude: 28.0510,
      address: "Behind Naledi Community Centre",
      routedTo: "Sanitation",
      reporter: { name: "Precious Dlamini", email: null, phone: "0821234567", wantsUpdates: false, anonymous: false },
      updates: [
        { status: "submitted" as const, note: "Report received and logged." },
      ],
    },
    {
      referenceNumber: "CR-2026-000004",
      category: "water_sewer",
      subType: "water_leak",
      description: "Water leaking from the pavement near the fire hydrant. Running for at least 4 days. A lot of water being wasted.",
      severity: "high" as const,
      status: "resolved" as const,
      latitude: -26.2060,
      longitude: 28.0490,
      address: "Elm Street, outside No. 45",
      routedTo: "Water Utility",
      reporter: null,
      updates: [
        { status: "submitted" as const, note: "Report received and logged." },
        { status: "assigned" as const, note: "Plumbing crew dispatched." },
        { status: "resolved" as const, note: "Leak repaired. Area restored." },
      ],
    },
    {
      referenceNumber: "CR-2026-000005",
      category: "parks_public_spaces",
      subType: "broken_equipment",
      description: "The swings in Riverside Park are broken — chains snapped. Kids are still trying to use them which is dangerous.",
      severity: "high" as const,
      status: "in_review" as const,
      latitude: -26.2015,
      longitude: 28.0455,
      address: "Riverside Park, near the tennis courts",
      routedTo: "Parks & Recreation",
      reporter: { name: null, email: "anon@example.com", wantsUpdates: true, anonymous: true },
      updates: [
        { status: "submitted" as const, note: "Report received and logged." },
        { status: "in_review" as const, note: "Parks team will inspect this week." },
      ],
    },
  ];

  for (const seed of seeds) {
    const report = await prisma.report.create({
      data: {
        referenceNumber: seed.referenceNumber,
        category: seed.category,
        subType: seed.subType,
        description: seed.description,
        severity: seed.severity,
        status: seed.status,
        latitude: seed.latitude,
        longitude: seed.longitude,
        address: seed.address,
        photoUrl: null,
        routedTo: seed.routedTo,
        ...(seed.reporter && {
          reporter: { create: seed.reporter },
        }),
      },
    });

    for (const update of seed.updates) {
      await prisma.statusUpdate.create({
        data: { reportId: report.id, ...update },
      });
    }
  }

  console.log(`Seeded ${seeds.length} reports.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
