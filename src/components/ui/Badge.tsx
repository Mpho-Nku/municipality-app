import type { ReportStatus, Severity } from "@/types";

const statusColors: Record<ReportStatus, string> = {
  submitted: "bg-blue-100 text-blue-800",
  in_review: "bg-yellow-100 text-yellow-800",
  assigned: "bg-purple-100 text-purple-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-gray-100 text-gray-700",
};

const statusLabels: Record<ReportStatus, string> = {
  submitted: "Submitted",
  in_review: "In Review",
  assigned: "Assigned",
  resolved: "Resolved",
  closed: "Closed",
};

const severityColors: Record<Severity, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-red-100 text-red-800",
};

interface StatusBadgeProps { status: ReportStatus }
interface SeverityBadgeProps { severity: Severity }

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${severityColors[severity]}`}>
      {severity}
    </span>
  );
}
