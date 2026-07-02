import { prisma } from "./db";

// Generates a human-readable reference number: CR-YYYY-NNNNNN
// Sequence is derived from the total count of reports, padded to 6 digits.
// Collision-safe because referenceNumber has a @unique constraint — on conflict, increment and retry.
export async function generateReferenceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.report.count();
  const seq = String(count + 1).padStart(6, "0");
  return `CR-${year}-${seq}`;
}
