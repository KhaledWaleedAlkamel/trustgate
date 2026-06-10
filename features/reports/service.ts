// Reports service. Read-only aggregator. Enforces:
//   - Any role with read access (VIEWER / CONTRIBUTOR / REVIEWER / ADMIN) may
//     view a report. Reports are read-only.
//   - Organization isolation: cross-org access returns null (no existence leak).
//   - Side-effect freedom: no review state mutation, no ApprovalRecord write,
//     no model invocation, no external action.
//
// ApprovalRecord shown in a report is the internal review decision record.
// Source-unit approval shown in a report is retrieval/citation eligibility —
// not legal sign-off, not compliance certification.

import type { SessionUser } from "@/lib/auth/session";
import type { ReviewsRepository } from "@/features/reviews/repository";
import { prismaReviewsRepository } from "@/features/reviews/repository";
import type { ClaimsRepository } from "@/features/claims/repository";
import { prismaClaimsRepository } from "@/features/claims/repository";
import type { FindingsRepository } from "@/features/findings/repository";
import { prismaFindingsRepository } from "@/features/findings/repository";
import type { RecommendationsRepository } from "@/features/recommendations/repository";
import { prismaRecommendationsRepository } from "@/features/recommendations/repository";
import type { ApprovalsRepository } from "@/features/approvals/repository";
import { prismaApprovalsRepository } from "@/features/approvals/repository";
import { citationsService } from "@/features/citations/service";
import {
  FINAL_DECISION_LABEL,
  type FinalDecision,
} from "@/features/approvals/types";
import type { EnrichedCitation } from "@/features/citations/types";
import type { ReviewRequestRecord } from "@/features/reviews/types";
import type { ReportFinding, ReviewReport } from "./types";

// Report access policy (Step 9 hardening):
//   ADMIN     — any review in their organization.
//   REVIEWER  — any review in their organization.
//   CONTRIBUTOR — only reviews they themselves created (same org).
//   VIEWER    — no report access in MVP.
// All denials and cross-org access return null — same NotFound-style behavior
// as the rest of the app, so report existence never leaks.
export function canAccessReport(
  user: Pick<SessionUser, "id" | "organizationId" | "role">,
  review: Pick<ReviewRequestRecord, "organizationId" | "createdById">,
): boolean {
  if (review.organizationId !== user.organizationId) return false;
  switch (user.role) {
    case "ADMIN":
    case "REVIEWER":
      return true;
    case "CONTRIBUTOR":
      return review.createdById === user.id;
    case "VIEWER":
      return false;
  }
}

export interface ReportsServiceDeps {
  reviews: ReviewsRepository;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  recommendations: RecommendationsRepository;
  approvals: ApprovalsRepository;
  listEnrichedCitationsForFinding: (
    findingId: string,
  ) => Promise<EnrichedCitation[]>;
}

export function makeReportsService(deps: ReportsServiceDeps) {
  const {
    reviews,
    claims,
    findings,
    recommendations,
    approvals,
    listEnrichedCitationsForFinding,
  } = deps;

  return {
    async getReportForUser(
      user: SessionUser,
      reviewRequestId: string,
    ): Promise<ReviewReport | null> {
      // VIEWER is denied before any DB read — nothing to leak even on hit.
      if (user.role === "VIEWER") return null;
      const review = await reviews.findByIdInOrg(
        reviewRequestId,
        user.organizationId,
      );
      if (!review) return null;
      if (!canAccessReport(user, review)) return null;

      const [claimRows, findingRows, decisions] = await Promise.all([
        claims.listByReview(review.id),
        findings.listByReview(review.id),
        approvals.listByReview(review.id),
      ]);

      const enriched: ReportFinding[] = [];
      for (const f of findingRows) {
        const [citations, recs] = await Promise.all([
          listEnrichedCitationsForFinding(f.id),
          recommendations.listByFinding(f.id),
        ]);
        enriched.push({ finding: f, citations, recommendations: recs });
      }

      const finalDecision: FinalDecision | null = review.finalDecision;
      return {
        review,
        finalDecision,
        finalDecisionLabel: finalDecision
          ? FINAL_DECISION_LABEL[finalDecision]
          : null,
        decisions,
        claims: claimRows,
        findings: enriched,
      };
    },
  };
}

export type ReportsService = ReturnType<typeof makeReportsService>;

export const reportsService: ReportsService = makeReportsService({
  reviews: prismaReviewsRepository,
  claims: prismaClaimsRepository,
  findings: prismaFindingsRepository,
  recommendations: prismaRecommendationsRepository,
  approvals: prismaApprovalsRepository,
  listEnrichedCitationsForFinding: (id) => citationsService.listForFinding(id),
});
