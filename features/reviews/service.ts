// Reviews business rules.
// Enforces: role allowlist, Zod validation, org scoping, audit logging, no AI.

import type { SessionUser, UserRole } from "@/lib/auth/session";
import { assertRole } from "@/lib/security/roles";
import type { AuditLogger } from "@/lib/audit/log";
import { CreateReviewRequestSchema } from "./schemas";
import type {
  DashboardCounts,
  ReviewRequestRecord,
  ReviewsRepository,
} from "./repository";
import { prismaReviewsRepository } from "./repository";
import { prismaAuditLogger } from "@/features/audit/service";
import type { ClaimsRepository } from "@/features/claims/repository";
import { prismaClaimsRepository } from "@/features/claims/repository";
import type { FindingsRepository } from "@/features/findings/repository";
import { prismaFindingsRepository } from "@/features/findings/repository";
import type { RiskAnalyzer } from "@/features/risk-rules/types";
import { riskRulesService } from "@/features/risk-rules/service";
import { type AttachCitations } from "@/features/citations/attachmentService";
import { makeSemanticAttachCitations } from "@/features/citations/semanticAttachmentService";
import { prismaCitationsRepository } from "@/features/citations/repository";
import { lazyDbSemanticRetrieval } from "@/features/sources/ingestion/prismaRepositories";
import { SEMANTIC_BUNDLE_K } from "@/lib/sources/retrievalConfig";
import { analyzeReview, type AnalysisResult } from "./analyze";

const CREATE_ALLOWED_ROLES: UserRole[] = ["CONTRIBUTOR", "REVIEWER", "ADMIN"];
const READ_ALLOWED_ROLES: UserRole[] = ["VIEWER", "CONTRIBUTOR", "REVIEWER", "ADMIN"];
const ANALYZE_ALLOWED_ROLES: UserRole[] = ["CONTRIBUTOR", "REVIEWER", "ADMIN"];

export interface ReviewsServiceDeps {
  reviews: ReviewsRepository;
  audit: AuditLogger;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  analyzer: RiskAnalyzer;
  attachCitations: AttachCitations;
}

export type { AnalysisResult };

export function makeReviewsService(deps: ReviewsServiceDeps) {
  const { reviews, audit, findings } = deps;

  return {
    async createReviewRequest(
      user: SessionUser,
      rawInput: unknown,
    ): Promise<ReviewRequestRecord> {
      assertRole(user, CREATE_ALLOWED_ROLES);
      const parsed = CreateReviewRequestSchema.parse(rawInput);
      const created = await reviews.create({
        organizationId: user.organizationId,
        createdById: user.id,
        title: parsed.title,
        mode: parsed.mode,
        audience: parsed.audience ?? null,
        riskTolerance: parsed.riskTolerance ?? null,
        inputText: parsed.inputText,
        status: "DRAFT",
      });
      await audit.record({
        organizationId: user.organizationId,
        actorId: user.id,
        action: "REVIEW_REQUEST_CREATED",
        entityType: "ReviewRequest",
        entityId: created.id,
        metadata: { mode: parsed.mode },
      });
      return created;
    },

    async listForUser(user: SessionUser): Promise<ReviewRequestRecord[]> {
      assertRole(user, READ_ALLOWED_ROLES);
      return reviews.listByOrg({ organizationId: user.organizationId });
    },

    async listRecentForUser(
      user: SessionUser,
      limit: number = 5,
    ): Promise<ReviewRequestRecord[]> {
      assertRole(user, READ_ALLOWED_ROLES);
      const capped = Math.min(Math.max(limit, 0), 50);
      return reviews.listByOrg({
        organizationId: user.organizationId,
        limit: capped,
      });
    },

    async getForUser(user: SessionUser, id: string) {
      assertRole(user, READ_ALLOWED_ROLES);
      return reviews.findByIdInOrg(id, user.organizationId);
    },

    async getReviewWithFindings(user: SessionUser, id: string) {
      assertRole(user, READ_ALLOWED_ROLES);
      const review = await reviews.findByIdInOrg(id, user.organizationId);
      if (!review) return null;
      const list = await findings.listByReview(id);
      return { review, findings: list };
    },

    async analyzeReviewForUser(
      user: SessionUser,
      id: string,
    ): Promise<AnalysisResult> {
      assertRole(user, ANALYZE_ALLOWED_ROLES);
      return analyzeReview(deps, user, id);
    },

    async getDashboardMetricsForUser(
      user: SessionUser,
    ): Promise<DashboardCounts> {
      // Dashboard counters are read-only and org-scoped. Any role with
      // read access (VIEWER and up) may see them.
      assertRole(user, READ_ALLOWED_ROLES);
      return reviews.getDashboardCountsInOrg(user.organizationId);
    },
  };
}

export const reviewsService = makeReviewsService({
  reviews: prismaReviewsRepository,
  audit: prismaAuditLogger,
  claims: prismaClaimsRepository,
  findings: prismaFindingsRepository,
  analyzer: riskRulesService,
  // Source Retrieval v2: semantic (embedding cosine) retrieval over the org's
  // approved unit corpus, replacing the v1 category collapse-locks. The DB
  // engine is lazily loaded so onnxruntime stays out of module-eval.
  //
  // NO relevance floor here on purpose: a rule already fired, so the finding is
  // a real concern — we attach its best-matching supporting articles, never gate
  // them out. The floor is for the open-ended demo ("is there any violation?"),
  // not the attach path; applying it here can starve a finding of citations.
  attachCitations: makeSemanticAttachCitations({
    citations: prismaCitationsRepository,
    retrieval: lazyDbSemanticRetrieval(),
    k: SEMANTIC_BUNDLE_K,
  }),
});
