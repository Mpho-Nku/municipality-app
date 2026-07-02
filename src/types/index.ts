export type Severity = "low" | "medium" | "high";
export type ReportStatus = "submitted" | "in_review" | "assigned" | "resolved" | "closed";

export interface ReportSummary {
  id: string;
  referenceNumber: string;
  category: string;
  subType: string | null;
  description: string;
  severity: Severity;
  status: ReportStatus;
  latitude: number;
  longitude: number;
  address: string;
  photoUrl: string | null;
  routedTo: string;
  createdAt: string;
  updatedAt: string;
  assignedAt?: string | null;
  assignedToName?: string | null;
}

export interface StatusUpdateEntry {
  id: string;
  status: ReportStatus;
  note: string | null;
  createdAt: string;
}

export interface ReportDetail extends ReportSummary {
  reporter: {
    name: string | null;
    email: string | null;
    phone: string | null;
    wantsUpdates: boolean;
    anonymous: boolean;
  } | null;
  statusUpdates: StatusUpdateEntry[];
  rating: number | null;
  ratingComment: string | null;
  ratedAt: string | null;
}

export interface FormState {
  step: number;
  category: string;
  subType: string;
  description: string;
  severity: Severity;
  latitude: number | null;
  longitude: number | null;
  address: string;
  photoUrl: string | null;
  photoFile: File | null;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  wantsUpdates: boolean;
  anonymous: boolean;
}
