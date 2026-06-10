import { z } from "zod";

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
