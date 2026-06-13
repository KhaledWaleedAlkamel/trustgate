import { z } from "zod";

export const SourceStatusSchema = z.enum([
  "SUPPORTED",
  "UNSUPPORTED",
  "PARTIALLY_SUPPORTED",
  "SOURCE_REQUIRED",
  "NOT_APPLICABLE",
]);

export const RiskCategorySchema = z.enum([
  "LEGAL",
  "REGULATORY_COMPLIANCE",
  "MISLEADING_CLAIM",
  "PRIVACY_CONFIDENTIALITY",
  "COMMERCIAL",
  "REPUTATION_CULTURAL",
  "AI_HALLUCINATION",
]);

export const RiskSeveritySchema = z.enum(["GREEN", "YELLOW", "RED", "BLACK"]);

export const AIClaimSchema = z.object({
  text: z.string().min(1).max(2000),
  claimType: z.string().min(1).max(100),
  sourceStatus: SourceStatusSchema,
  confidence: z.number().min(0).max(1),
}).strict();

export const AISourceReferenceSchema = z.object({
  source_unit_id: z.string().min(1).max(200),
}).strict();

export const AIFindingSchema = z.object({
  category: RiskCategorySchema,
  severity: RiskSeveritySchema,
  title: z.string().min(1).max(200),
  explanation: z.string().min(1).max(4000),
  evidence: z.string().max(2000).optional(),
  escalationRequired: z.boolean(),
  sourceReferences: z.array(AISourceReferenceSchema).max(20).optional(),
}).strict();

export const AIRecommendationSchema = z.object({
  findingTitle: z.string().min(1).max(200),
  action: z.string().min(1).max(2000),
  saferWording: z.string().max(4000).optional(),
  ownerRole: z.string().min(1).max(50),
}).strict();

export const AIReviewOutputSchema = z.object({
  executiveSummary: z.string().min(1).max(5000),
  claims: z.array(AIClaimSchema).max(100),
  findings: z.array(AIFindingSchema).max(100),
  recommendations: z.array(AIRecommendationSchema).max(100),
  questionsForReviewer: z.array(z.string().max(500)).max(50),
  boundaryNotice: z.string().min(1).max(1000),
}).strict();

export type AIReviewOutput = z.infer<typeof AIReviewOutputSchema>;
