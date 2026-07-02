import { prisma } from "./db";

interface NotifyOptions {
  userId: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
}

export async function notify(options: NotifyOptions | NotifyOptions[]) {
  const entries = Array.isArray(options) ? options : [options];
  if (entries.length === 0) return;
  await prisma.notification.createMany({ data: entries });
}

/** Notify all admins */
export async function notifyAdmins(opts: Omit<NotifyOptions, "userId">) {
  const admins = await prisma.user.findMany({
    where: { role: "admin" },
    select: { id: true },
  });
  await notify(admins.map((a) => ({ ...opts, userId: a.id })));
}

/**
 * Notify all residents using cursor-based chunking.
 * At 400k users a single findMany + createMany would OOM and timeout —
 * this processes CHUNK_SIZE rows at a time and never holds more than one
 * chunk in memory.
 */
export async function notifyAllResidents(opts: Omit<NotifyOptions, "userId">) {
  const CHUNK_SIZE = 500;
  let cursor: string | undefined;

  while (true) {
    const residents = await prisma.user.findMany({
      where: { role: "user" },
      select: { id: true },
      take: CHUNK_SIZE,
      orderBy: { id: "asc" },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    if (residents.length === 0) break;

    await prisma.notification.createMany({
      data: residents.map((r) => ({ ...opts, userId: r.id })),
    });

    if (residents.length < CHUNK_SIZE) break;
    cursor = residents[residents.length - 1].id;
  }
}

/** Notify all staff in a department */
export async function notifyDepartment(department: string, opts: Omit<NotifyOptions, "userId">) {
  const staff = await prisma.user.findMany({
    where: { role: "staff", department },
    select: { id: true },
  });
  await notify(staff.map((s) => ({ ...opts, userId: s.id })));
}
