// Domain types for the approvals feature. ApprovalRecord = internal review
// decision record, not legal approval and not compliance certification.

export type FinalDecision =
  | "APPROVED_FOR_USE"
  | "NEEDS_REVISION"
  | "ESCALATE_TO_LEGAL"
  | "REJECTED";

export interface ApprovalRecordRecord {
  id: string;
  reviewRequestId: string;
  reviewerId: string;
  decision: FinalDecision;
  comment: string | null;
  createdAt: Date;
}

// Safe UI labels — chosen to avoid implying legal sign-off or certification.
export const FINAL_DECISION_LABEL: Record<FinalDecision, string> = {
  APPROVED_FOR_USE: "Approved for internal use",
  NEEDS_REVISION: "Needs revision",
  ESCALATE_TO_LEGAL: "Escalate for expert review",
  REJECTED: "Do not use",
};
