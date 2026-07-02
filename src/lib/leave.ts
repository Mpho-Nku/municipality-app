import { prisma } from "@/lib/db";

// Call at the top of any server page that reads staff availability.
// Clears onLeave for anyone whose leaveTo has passed.
export async function clearExpiredLeave(): Promise<void> {
  await prisma.user.updateMany({
    where: {
      onLeave: true,
      leaveTo: { lte: new Date() },
    },
    data: { onLeave: false, leaveFrom: null, leaveTo: null },
  });
}
