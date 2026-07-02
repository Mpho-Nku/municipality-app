import type { CategoryId } from "./categories";

/** Resolution SLA in hours per category, measured from `createdAt` */
export const SLA_HOURS: Record<CategoryId | "other", number> = {
  water_sewer:         4,    // burst pipes, sewer overflow — emergency
  animal_control:      24,   // stray/injured animal
  noise_nuisance:      24,   // active disturbance
  street_lighting:     48,   // safety risk after dark
  waste_sanitation:    48,   // health hazard
  roads_sidewalks:     120,  // 5 days
  graffiti_vandalism:  120,  // 5 days
  public_facilities:   120,  // 5 days
  parks_public_spaces: 168,  // 7 days
  other:               168,  // 7 days
};

export type SlaStatus = "on_track" | "at_risk" | "breached" | "met" | "missed";

export interface SlaResult {
  status: SlaStatus;
  /** Percentage of SLA window elapsed (can exceed 100 when breached) */
  pct: number;
  /** Hours remaining (negative when breached/missed) */
  hoursLeft: number;
  /** The deadline timestamp */
  deadline: Date;
  /** SLA window in hours for this category */
  slaHours: number;
}

export function getSlaHours(category: string): number {
  return SLA_HOURS[category as CategoryId] ?? SLA_HOURS.other;
}

export function getSlaDeadline(category: string, createdAt: Date): Date {
  return new Date(createdAt.getTime() + getSlaHours(category) * 3_600_000);
}

/**
 * Compute SLA status for a report.
 * @param resolvedAt  Pass the timestamp when the report was resolved/closed, or null if still open.
 */
export function getSlaResult(
  category: string,
  createdAt: Date,
  resolvedAt: Date | null = null,
): SlaResult {
  const slaHours = getSlaHours(category);
  const deadline = getSlaDeadline(category, createdAt);
  const now = resolvedAt ?? new Date();
  const totalMs = slaHours * 3_600_000;
  const elapsedMs = now.getTime() - createdAt.getTime();
  const pct = Math.round((elapsedMs / totalMs) * 100);
  const hoursLeft = (deadline.getTime() - now.getTime()) / 3_600_000;

  let status: SlaStatus;
  if (resolvedAt) {
    status = hoursLeft >= 0 ? "met" : "missed";
  } else if (pct >= 100) {
    status = "breached";
  } else if (pct >= 70) {
    status = "at_risk";
  } else {
    status = "on_track";
  }

  return { status, pct, hoursLeft, deadline, slaHours };
}

export function formatHoursLeft(hoursLeft: number): string {
  const abs = Math.abs(hoursLeft);
  if (abs < 1) return `${Math.round(abs * 60)}m`;
  if (abs < 24) return `${Math.round(abs)}h`;
  return `${(abs / 24).toFixed(1)}d`;
}

export const SLA_STYLE: Record<SlaStatus, { label: string; badge: string; bar: string; dot: string }> = {
  on_track: { label: "On track",  badge: "bg-green-100 text-green-700 border-green-200",  bar: "bg-green-500",  dot: "bg-green-500"  },
  at_risk:  { label: "At risk",   badge: "bg-amber-100 text-amber-700 border-amber-200",  bar: "bg-amber-500",  dot: "bg-amber-500"  },
  breached: { label: "Breached",  badge: "bg-red-100 text-red-700 border-red-200",        bar: "bg-red-500",    dot: "bg-red-500"    },
  met:      { label: "SLA met",   badge: "bg-green-100 text-green-700 border-green-200",  bar: "bg-green-500",  dot: "bg-green-500"  },
  missed:   { label: "SLA missed",badge: "bg-red-100 text-red-700 border-red-200",        bar: "bg-red-500",    dot: "bg-red-500"    },
};
