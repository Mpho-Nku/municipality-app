import { z } from "zod";

export const SeveritySchema = z.enum(["low", "medium", "high"]);
export const StatusSchema = z.enum(["submitted", "in_review", "assigned", "resolved", "closed"]);

export const CategorySchema = z.enum([
  "roads_sidewalks",
  "street_lighting",
  "waste_sanitation",
  "water_sewer",
  "parks_public_spaces",
  "graffiti_vandalism",
  "animal_control",
  "noise_nuisance",
  "public_facilities",
  "other",
]);

export const ReporterSchema = z.object({
  name: z.string().max(120).optional(),
  email: z.string().email().max(254).optional(),
  phone: z.string().max(20).optional(),
  wantsUpdates: z.boolean().default(false),
  anonymous: z.boolean().default(false),
});

export const CreateReportSchema = z.object({
  category: CategorySchema,
  subType: z.string().max(60).optional(),
  description: z.string().min(10, "Please describe the issue in at least 10 characters").max(2000),
  severity: SeveritySchema,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().min(3).max(300),
  photoUrl: z.string().url().optional().nullable(),
  userId: z.string().cuid().optional(),
  reporter: ReporterSchema.optional(),
});

export const StatusUpdateSchema = z.object({
  status: StatusSchema,
  note: z.string().max(1000).optional(),
});

export const ReportFilterSchema = z.object({
  category: CategorySchema.optional(),
  status: StatusSchema.optional(),
  severity: SeveritySchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateReportInput = z.infer<typeof CreateReportSchema>;
export type StatusUpdateInput = z.infer<typeof StatusUpdateSchema>;
export type ReportFilterInput = z.infer<typeof ReportFilterSchema>;
