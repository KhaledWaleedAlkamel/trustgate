// Domain types for the reports feature.
// A report is a read-only aggregate over an existing ReviewRequest. It never
// owns review state, never sets finalDecision, and never mutates audit history.

import type { ReviewRequestRecord } from "@/features/reviews/types";
import type { ClaimRecord } from "@/features/claims/repository";
import type { RiskFindingRecord } from "@/features/findings/repository";
import type { RecommendationRecord } from "@/features/recommendations/types";
import type { EnrichedCitation } from "@/features/citations/types";
import type {
  ApprovalRecordRecord,
  FinalDecision,
} from "@/features/approvals/types";

export interface ReportFinding {
  finding: RiskFindingRecord;
  citations: EnrichedCitation[];
  recommendations: RecommendationRecord[];
}

export interface ReviewReport {
  review: ReviewRequestRecord;
  finalDecision: FinalDecision | null;
  finalDecisionLabel: string | null;
  decisions: ApprovalRecordRecord[];
  claims: ClaimRecord[];
  findings: ReportFinding[];
}
