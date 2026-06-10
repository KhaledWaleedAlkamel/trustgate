import { z } from "zod";

export const SourceApprovalStatusSchema = z.enum([
  "DRAFT",
  "APPROVED",
  "DEPRECATED",
  "DISABLED",
]);

export const DocumentProfileSchema = z.object({
  sourceType: z.string().min(1),
  structureType: z.string().min(1),
  defaultUnitType: z.string().min(1),
  hasChapters: z.boolean(),
  hasDefinitions: z.boolean(),
  hasExamples: z.boolean(),
  dependencyStrategy: z.string().min(1),
  citationStyle: z.string().min(1),
  governingTextNote: z.string().optional(),
  profileNotes: z.string().optional(),
});
