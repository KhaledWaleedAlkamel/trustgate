// AI review orchestration.
// Pipeline: role check → org-scoped fetch → status guard → provider call →
// Zod validation → persist (claims/findings/recommendations/promptRun) → audit.

import type { SessionUser, UserRole } from "@/lib/auth/session";
import { assertRole } from "@/lib/security/roles";
import { NotFoundError } from "@/lib/security/orgAccess";
import type { AuditLogger } from "@/lib/audit/log";
import type { ClaimRecord } from "@/features/claims/repository";
import type { ReviewRequestRecord, ReviewsRepository } from "@/features/reviews/repository";
import { prismaReviewsRepository } from "@/features/reviews/repository";
import type { ClaimsRepository } from "@/features/claims/repository";
import { prismaClaimsRepository } from "@/features/claims/repository";
import type { FindingsRepository } from "@/features/findings/repository";
import { prismaFindingsRepository } from "@/features/findings/repository";
import type { RecommendationsRepository } from "@/features/recommendations/repository";
import { prismaRecommendationsRepository } from "@/features/recommendations/repository";
import type {
  PromptRunRecord,
  PromptRunsRepository,
} from "@/features/prompt-runs/repository";
import { prismaPromptRunsRepository } from "@/features/prompt-runs/repository";
import { prismaAuditLogger } from "@/features/audit/service";
import { type AttachCitations } from "@/features/citations/attachmentService";
import { makeSemanticAttachCitations } from "@/features/citations/semanticAttachmentService";
import { prismaCitationsRepository } from "@/features/citations/repository";
import { lazyDbSemanticRetrieval } from "@/features/sources/ingestion/prismaRepositories";
import { SEMANTIC_BUNDLE_K } from "@/lib/sources/retrievalConfig";
import {
  makeCitationRetrievalService,
  type CitationRetrievalService,
  type RetrievedUnit,
} from "@/features/sources/citationRetrieval";
import { prismaCitationReadRepository } from "@/features/sources/repository";
import { AIReviewOutputSchema, type AIReviewOutput } from "./schemas";
import type {
  AIProvider,
  AIProviderInput,
  AIProviderSourceUnit,
} from "./types";
import { defaultAIProvider } from "./provider";
import { aiProviderDisplayNameFromRun } from "./provider";
import { persistAIRun } from "./persist";
import { sanitizeAIOutputSourceReferences } from "./chatCompletionProvider";

const ALLOWED_ROLES: UserRole[] = ["CONTRIBUTOR", "REVIEWER", "ADMIN"];
const READ_ALLOWED_ROLES: UserRole[] = ["VIEWER", "CONTRIBUTOR", "REVIEWER", "ADMIN"];

export interface AIReviewDeps {
  reviews: ReviewsRepository;
  audit: AuditLogger;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  recommendations: RecommendationsRepository;
  promptRuns: PromptRunsRepository;
  provider: AIProvider;
  attachCitations: AttachCitations;
  citationRetrieval: CitationRetrievalService;
}

export interface AIReviewResult {
  review: ReviewRequestRecord;
  promptRun: PromptRunRecord;
  aiOutput: AIReviewOutput;
}

export interface AIAdvisoryFindingView {
  finding: Awaited<ReturnType<FindingsRepository["listByReview"]>>[number];
  recommendations: Awaited<ReturnType<RecommendationsRepository["listByFinding"]>>;
}

export interface AIAdvisoryView {
  promptRun: PromptRunRecord;
  providerLabel: string;
  claims: ClaimRecord[];
  findings: AIAdvisoryFindingView[];
}

function toProviderSourceUnit(unit: RetrievedUnit): AIProviderSourceUnit {
  return {
    sourceUnitId: unit.unit.id,
    unitKey: unit.unit.unitKey,
    title: unit.unit.title,
    sourceName: unit.policySource.name,
    citationLabel: `${unit.policySource.name} · ${unit.unit.unitLabel} — ${unit.unit.title}`,
    text: unit.unit.text,
  };
}

export function makeAIReviewService(deps: AIReviewDeps) {
  return {
    async getAIAdvisoryForUser(
      user: SessionUser,
      id: string,
    ): Promise<AIAdvisoryView | null> {
      assertRole(user, READ_ALLOWED_ROLES);
      const review = await deps.reviews.findByIdInOrg(id, user.organizationId);
      if (!review) return null;
      const [promptRun] = await deps.promptRuns.listByReview(review.id);
      if (!promptRun) return null;

      const [claims, findings] = await Promise.all([
        deps.claims.listByReview(review.id),
        deps.findings.listByReview(review.id),
      ]);
      const createdByAI = (createdAt: Date) =>
        createdAt.getTime() >= promptRun.createdAt.getTime();
      const aiFindings = findings.filter((finding) =>
        createdByAI(finding.createdAt),
      );
      const withRecommendations = await Promise.all(
        aiFindings.map(async (finding) => ({
          finding,
          recommendations: await deps.recommendations.listByFinding(finding.id),
        })),
      );

      return {
        promptRun,
        providerLabel: aiProviderDisplayNameFromRun(
          promptRun.promptVersion.split("-")[0],
          promptRun.promptVersion,
        ),
        claims: claims.filter((claim) => createdByAI(claim.createdAt)),
        findings: withRecommendations,
      };
    },

    async runAIReviewForUser(user: SessionUser, id: string): Promise<AIReviewResult> {
      assertRole(user, ALLOWED_ROLES);
      const review = await deps.reviews.findByIdInOrg(id, user.organizationId);
      if (!review) throw new NotFoundError();
      // AI review may run only on reviews that have gone through rule-based analysis.
      // DRAFT, DECIDED, and ARCHIVED are all rejected here.
      if (review.status !== "READY_FOR_REVIEW") {
        throw new Error("REVIEW_NOT_READY_FOR_AI");
      }
      // One AI run per ReviewRequest in Step 6 — prevents duplicate
      // AI claims/findings/recommendations/prompt runs from re-clicks.
      const existingRuns = await deps.promptRuns.listByReview(review.id);
      if (existingRuns.length > 0) {
        throw new Error("AI_REVIEW_ALREADY_RUN");
      }

      const ruleFindings = await deps.findings.listByReview(review.id);
      const approvedSourceUnitsById = new Map<string, AIProviderSourceUnit>();
      const providerRuleFindings = [];
      for (const f of ruleFindings) {
        const bundle = await deps.citationRetrieval.retrieveCitationsForFinding({
          organizationId: review.organizationId,
          reviewMode: review.mode,
          findingCategory: f.category,
          findingTitle: f.title,
          findingReason: f.explanation,
          matchedText: f.evidence ?? "",
        });
        const findingSourceUnits = [
          ...bundle.primarySourceUnits,
          ...bundle.requiredContextUnits,
        ].map(toProviderSourceUnit);
        for (const unit of findingSourceUnits) {
          approvedSourceUnitsById.set(unit.sourceUnitId, unit);
        }
        providerRuleFindings.push({
          category: f.category,
          severity: f.severity,
          title: f.title,
          explanation: f.explanation,
          evidence: f.evidence,
          approvedSourceUnits: findingSourceUnits,
        });
      }
      const providerInput: AIProviderInput = {
        reviewRequestId: review.id,
        inputText: review.inputText,
        mode: review.mode,
        audience: review.audience,
        ruleFindings: providerRuleFindings,
        approvedSourceUnits: Array.from(approvedSourceUnitsById.values()),
      };

      const providerResult = await deps.provider.run(providerInput);

      const parsed = AIReviewOutputSchema.safeParse(providerResult.output);
      if (!parsed.success) throw new Error("AI_OUTPUT_INVALID");
      const output = sanitizeAIOutputSourceReferences(
        parsed.data,
        new Set(providerInput.approvedSourceUnits.map((unit) => unit.sourceUnitId)),
      );

      const { review: updated, promptRun } = await persistAIRun(deps, {
        user,
        review,
        providerInput,
        providerResult,
        output,
      });

      return { review: updated, promptRun, aiOutput: output };
    },
  };
}

const aiCitationRetrieval = makeCitationRetrievalService({
  repo: prismaCitationReadRepository,
});

export const aiReviewService = makeAIReviewService({
  reviews: prismaReviewsRepository,
  audit: prismaAuditLogger,
  claims: prismaClaimsRepository,
  findings: prismaFindingsRepository,
  recommendations: prismaRecommendationsRepository,
  promptRuns: prismaPromptRunsRepository,
  provider: defaultAIProvider,
  // Grounding context (the source units the LLM reasons over) still uses the
  // v1 lexical engine; migrating that to semantic needs the engine to emit
  // provider source units (follow-up). The citations attached to AI findings,
  // however, use Source Retrieval v2 (semantic) — same as the rule path.
  citationRetrieval: aiCitationRetrieval,
  // No relevance floor on the attach path — a fired finding always keeps its
  // best-matching supporting articles (the floor is demo-only). See reviews/service.
  attachCitations: makeSemanticAttachCitations({
    citations: prismaCitationsRepository,
    retrieval: lazyDbSemanticRetrieval(),
    k: SEMANTIC_BUNDLE_K,
  }),
});
