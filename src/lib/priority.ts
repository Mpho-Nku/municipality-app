// Priority scoring — no external AI.
//
// score = severityPts(35) + categoryPts(25) + agePts(20) + assignmentPts(20)
//
// 80-100 → Critical  60-79 → High  40-59 → Medium  20-39 → Low  0-19 → Routine

export type PriorityLabel = "Critical" | "High" | "Medium" | "Low" | "Routine";

export interface PriorityResult {
  score: number;         // 0-100
  label: PriorityLabel;
  badgeClass: string;
  dotClass: string;
  textClass: string;
}

// Category urgency ceiling (25 pts max)
// Mirrors the SLA table — tighter SLA = higher inherent urgency
const CATEGORY_URGENCY: Record<string, number> = {
  water_sewer:         25,  // burst pipe / sewage — health emergency
  animal_control:      20,  // bites, injured animals
  street_lighting:     18,  // night-time safety
  noise_nuisance:      15,
  roads_sidewalks:     14,
  waste_sanitation:    12,
  public_facilities:   10,
  graffiti_vandalism:   8,
  parks_public_spaces:  6,
  other:                5,
};

function severityPts(severity: string): number {
  return severity === "high" ? 35 : severity === "medium" ? 20 : 5;
}

function categoryPts(category: string): number {
  return CATEGORY_URGENCY[category] ?? 5;
}

function agePts(createdAt: Date): number {
  const h = (Date.now() - createdAt.getTime()) / 3_600_000;
  if (h < 2)   return 0;
  if (h < 6)   return 3;
  if (h < 24)  return 7;
  if (h < 72)  return 12;   // < 3 days
  if (h < 168) return 17;   // < 7 days
  return 20;
}

function assignmentPts(status: string, assignedAt: Date | null | undefined): number {
  if (status === "resolved" || status === "closed") return 0;
  if (!assignedAt) return 20;   // unassigned = max urgency
  const h = (Date.now() - assignedAt.getTime()) / 3_600_000;
  return h > 24 ? 10 : 0;      // assigned but not progressed in 24 h
}

export function computePriority(report: {
  severity: string;
  category: string;
  createdAt: Date | string;
  status: string;
  assignedAt?: Date | string | null;
}): PriorityResult {
  const created =
    typeof report.createdAt === "string" ? new Date(report.createdAt) : report.createdAt;
  const assigned = report.assignedAt
    ? typeof report.assignedAt === "string"
      ? new Date(report.assignedAt)
      : report.assignedAt
    : null;

  const score = Math.min(
    100,
    Math.round(
      severityPts(report.severity) +
      categoryPts(report.category) +
      agePts(created) +
      assignmentPts(report.status, assigned)
    )
  );

  if (score >= 80) return { score, label: "Critical", badgeClass: "bg-red-100 text-red-700 border border-red-200",    dotClass: "bg-red-500",    textClass: "text-red-700"    };
  if (score >= 60) return { score, label: "High",     badgeClass: "bg-orange-100 text-orange-700 border border-orange-200", dotClass: "bg-orange-500", textClass: "text-orange-700" };
  if (score >= 40) return { score, label: "Medium",   badgeClass: "bg-amber-100 text-amber-700 border border-amber-200",   dotClass: "bg-amber-500",  textClass: "text-amber-700"  };
  if (score >= 20) return { score, label: "Low",      badgeClass: "bg-blue-100 text-blue-700 border border-blue-200",      dotClass: "bg-blue-500",   textClass: "text-blue-700"   };
  return               { score, label: "Routine",  badgeClass: "bg-gray-100 text-gray-500 border border-gray-200",     dotClass: "bg-gray-400",   textClass: "text-gray-500"   };
}
