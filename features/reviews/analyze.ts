// analyze logic for reviewsService.analyzeReviewForUser, extracted for size.

import type { SessionUser } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/security/orgAccess";
import type { AuditLogger } from "@/lib/audit/log";
import type { ClaimRecord, ClaimsRepository } from "@/features/claims/repository";
import type {
  FindingsRepository,
  RiskFindingRecord,
} from "@/features/findings/repository";
import type { RiskAnalyzer, RuleHit } from "@/features/risk-rules/types";
import type { AttachCitations } from "@/features/citations/attachmentService";
import { extractPdplArticle10PurposeChangeMetadata } from "@/features/findings/metadata";
import type { ReviewRequestRecord, ReviewsRepository } from "./repository";
import type { RiskSeverity } from "./types";

export interface AnalysisResult {
  review: ReviewRequestRecord;
  claims: ClaimRecord[];
  findings: RiskFindingRecord[];
}

export interface AnalyzeDeps {
  reviews: ReviewsRepository;
  audit: AuditLogger;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  analyzer: RiskAnalyzer;
  attachCitations: AttachCitations;
}

const SEVERITY_RANK: Record<RiskSeverity, number> = {
  GREEN: 0,
  YELLOW: 1,
  RED: 2,
  BLACK: 3,
};

function highestSeverity(hits: RuleHit[]): RiskSeverity {
  let max: RiskSeverity = "GREEN";
  for (const h of hits) {
    if (SEVERITY_RANK[h.severity] > SEVERITY_RANK[max]) max = h.severity;
  }
  return max;
}

export async function analyzeReview(
  deps: AnalyzeDeps,
  user: SessionUser,
  id: string,
): Promise<AnalysisResult> {
  const { reviews, audit, claims, findings, analyzer } = deps;

  const review = await reviews.findByIdInOrg(id, user.organizationId);
  if (!review) throw new NotFoundError();
  // Only DRAFT may be analyzed. Prevents duplicate claim/finding rows on re-run
  // and prevents mutating already-decided or archived reviews.
  if (review.status !== "DRAFT") throw new Error("REVIEW_NOT_DRAFT");

  const hits = analyzer.analyze({ text: review.inputText });
  const riskLevel = highestSeverity(hits);

  const createdClaims: ClaimRecord[] = [];
  const createdFindings: RiskFindingRecord[] = [];
  for (const hit of hits) {
    const claim = await claims.createForReview({
      reviewRequestId: review.id,
      text: hit.matchedText,
      claimType: "DETECTED",
      sourceStatus: "UNVERIFIED",
      confidence: null,
    });
    createdClaims.push(claim);
    // v1 deterministic metadata is scoped to a single rule
    // (PC.PERSONAL_DATA_PURPOSE_CHANGE). The extractor returns null for
    // every other rule, so unrelated findings stay metadata-free.
    const metadata = extractPdplArticle10PurposeChangeMetadata(
      hit.ruleId,
      hit.matchedText,
    );
    const finding = await findings.createForReview({
      reviewRequestId: review.id,
      claimId: claim.id,
      category: hit.category,
      severity: hit.severity,
      title: hit.title,
      explanation: hit.explanation,
      evidence: hit.matchedText,
      escalationRequired: hit.escalationRequired,
      metadata,
    });
    createdFindings.push(finding);
    await deps.attachCitations({
      id: finding.id,
      category: finding.category,
      organizationId: review.organizationId,
      reviewMode: review.mode,
      title: hit.title,
      reason: hit.explanation,
      matchedText: hit.matchedText,
    });
  }

  const updated = await reviews.updateAnalysisOutcome(review.id, {
    status: "READY_FOR_REVIEW",
    riskLevel,
  });

  await audit.record({
    organizationId: user.organizationId,
    actorId: user.id,
    action: "REVIEW_REQUEST_ANALYZED",
    entityType: "ReviewRequest",
    entityId: review.id,
    metadata: { findingsCount: createdFindings.length, riskLevel },
  });

  return { review: updated, claims: createdClaims, findings: createdFindings };
}
