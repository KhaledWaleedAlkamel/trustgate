import { z } from "zod";

export const ReviewModeSchema = z.enum([
  "AI_OUTPUT_SOURCE_REVIEW",
  "PUBLIC_CLAIMS_REVIEW",
  "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
  "LEGAL_PRE_REVIEW",
]);

export const CreateReviewRequestSchema = z.object({
  title: z.string().trim().min(1, "title is required").max(200),
  mode: ReviewModeSchema,
  audience: z.string().max(200).optional(),
  riskTolerance: z.string().max(50).optional(),
  inputText: z.string().min(1, "inputText is required").max(200_000),
});

export type CreateReviewRequestInput = z.infer<typeof CreateReviewRequestSchema>;
