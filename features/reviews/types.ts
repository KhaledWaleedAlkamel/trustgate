// Domain types for the reviews feature.
// Defined locally so service/test code does not depend on @prisma/client directly.

export type ReviewMode =
  | "AI_OUTPUT_SOURCE_REVIEW"
  | "PUBLIC_CLAIMS_REVIEW"
  | "PROPOSAL_CUSTOMER_MESSAGE_REVIEW"
  | "LEGAL_PRE_REVIEW";

export type ReviewStatus =
  | "DRAFT"
  | "ANALYZING"
  | "READY_FOR_REVIEW"
  | "DECIDED"
  | "ARCHIVED";

export type FinalDecision =
  | "APPROVED_FOR_USE"
  | "NEEDS_REVISION"
  | "ESCALATE_TO_LEGAL"
  | "REJECTED";

export type RiskSeverity = "GREEN" | "YELLOW" | "RED" | "BLACK";

export interface ReviewRequestRecord {
  id: string;
  organizationId: string;
  createdById: string;
  title: string;
  mode: ReviewMode;
  audience: string | null;
  riskTolerance: string | null;
  inputText: string;
  status: ReviewStatus;
  finalDecision: FinalDecision | null;
  riskLevel: RiskSeverity | null;
  createdAt: Date;
  updatedAt: Date;
}
