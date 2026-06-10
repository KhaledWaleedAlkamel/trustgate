import { z } from "zod";

export const FinalDecisionSchema = z.enum([
  "APPROVED_FOR_USE",
  "NEEDS_REVISION",
  "ESCALATE_TO_LEGAL",
  "REJECTED",
]);

export const RecordApprovalSchema = z.object({
  reviewRequestId: z.string().min(1),
  finalDecision: FinalDecisionSchema,
  reviewerNote: z.string().max(2000).optional(),
});

export type RecordApprovalInput = z.infer<typeof RecordApprovalSchema>;
