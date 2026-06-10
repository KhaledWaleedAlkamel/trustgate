// Approvals service. Records the human reviewer's internal review decision and
// surfaces the approval queue. Enforces:
//   - Only REVIEWER or ADMIN may record a decision.
//   - Cross-organization access returns NOT_FOUND (never leaks existence).
//   - Decisions are only allowed on READY_FOR_REVIEW reviews; DRAFT / DECIDED /
//     ARCHIVED are refused with INVALID_REVIEW_STATUS.
//   - Every recorded decision writes a REVIEW_DECISION_RECORDED AuditEvent.
//   - Decisions never trigger AI runs, model invocations, or external actions.
//
// ApprovalRecord here means "internal review decision record". It is not legal
// approval, compliance certification, or a legal opinion.

import type { SessionUser, UserRole } from "@/lib/auth/session";
import { assertRole } from "@/lib/security/roles";
import { NotFoundError } from "@/lib/security/orgAccess";
import type { AuditLogger } from "@/lib/audit/log";
import { RecordApprovalSchema } from "./schemas";
import type { ApprovalRecordRecord, FinalDecision } from "./types";
import type { ApprovalsRepository } from "./repository";
import { prismaApprovalsRepository } from "./repository";
import type { ReviewsRepository } from "@/features/reviews/repository";
import { prismaReviewsRepository } from "@/features/reviews/repository";
import type { FindingsRepository } from "@/features/findings/repository";
import { prismaFindingsRepository } from "@/features/findings/repository";
import type { CitationsRepository } from "@/features/citations/repository";
import { prismaCitationsRepository } from "@/features/citations/repository";
import { prismaAuditLogger } from "@/features/audit/service";
import type {
  ReviewMode,
  ReviewRequestRecord,
  RiskSeverity,
} from "@/features/reviews/types";

const DECISION_ROLES: UserRole[] = ["REVIEWER", "ADMIN"];
const QUEUE_ROLES: UserRole[] = ["VIEWER", "CONTRIBUTOR", "REVIEWER", "ADMIN"];

export interface QueueItem {
  id: string;
  title: string;
  mode: ReviewMode;
  riskLevel: RiskSeverity | null;
  createdAt: Date;
  hasCitations: boolean;
}

export interface ApprovalsServiceDeps {
  reviews: ReviewsRepository;
  approvals: ApprovalsRepository;
  audit: AuditLogger;
  findings: FindingsRepository;
  citations: CitationsRepository;
}

export function makeApprovalsService(deps: ApprovalsServiceDeps) {
  const { reviews, approvals, audit, findings, citations } = deps;

  async function reviewHasCitations(reviewId: string): Promise<boolean> {
    const list = await findings.listByReview(reviewId);
    for (const f of list) {
      const c = await citations.listByFinding(f.id);
      if (c.length > 0) return true;
    }
    return false;
  }

  return {
    async recordDecision(
      user: SessionUser,
      rawInput: unknown,
    ): Promise<ApprovalRecordRecord> {
      assertRole(user, DECISION_ROLES);
      const input = RecordApprovalSchema.parse(rawInput);

      const review = await reviews.findByIdInOrg(
        input.reviewRequestId,
        user.organizationId,
      );
      if (!review) throw new NotFoundError();
      if (review.status !== "READY_FOR_REVIEW") {
        throw new Error("INVALID_REVIEW_STATUS");
      }

      const record = await approvals.create({
        reviewRequestId: review.id,
        reviewerId: user.id,
        decision: input.finalDecision,
        comment: input.reviewerNote ?? null,
      });

      await reviews.updateDecision(review.id, {
        finalDecision: input.finalDecision,
        status: "DECIDED",
      });

      await audit.record({
        organizationId: user.organizationId,
        actorId: user.id,
        action: "REVIEW_DECISION_RECORDED",
        entityType: "ReviewRequest",
        entityId: review.id,
        metadata: { decision: input.finalDecision },
      });

      return record;
    },

    async listApprovalQueueForUser(user: SessionUser): Promise<QueueItem[]> {
      assertRole(user, QUEUE_ROLES);
      const rows = await reviews.listByStatusInOrg(
        user.organizationId,
        "READY_FOR_REVIEW",
      );
      const out: QueueItem[] = [];
      for (const r of rows) {
        out.push({
          id: r.id,
          title: r.title,
          mode: r.mode,
          riskLevel: r.riskLevel,
          createdAt: r.createdAt,
          hasCitations: await reviewHasCitations(r.id),
        });
      }
      return out;
    },

    async listForReview(
      user: SessionUser,
      reviewId: string,
    ): Promise<ApprovalRecordRecord[]> {
      assertRole(user, QUEUE_ROLES);
      const review = await reviews.findByIdInOrg(reviewId, user.organizationId);
      if (!review) throw new NotFoundError();
      return approvals.listByReview(review.id);
    },
  };
}

export type ApprovalsService = ReturnType<typeof makeApprovalsService>;

export const approvalsService: ApprovalsService = makeApprovalsService({
  reviews: prismaReviewsRepository,
  approvals: prismaApprovalsRepository,
  audit: prismaAuditLogger,
  findings: prismaFindingsRepository,
  citations: prismaCitationsRepository,
});

export type { FinalDecision, ReviewRequestRecord };
