// Persist a validated AI output into Claim, RiskFinding, Recommendation, and PromptRun rows.
// Pure orchestration — no provider call, no Zod parse. Called by service.ts after validation.

import { createHash } from "node:crypto";
import type { AuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import type { ClaimsRepository } from "@/features/claims/repository";
import type {
  FindingsRepository,
  RiskFindingRecord,
} from "@/features/findings/repository";
import type {
  PromptRunRecord,
  PromptRunsRepository,
} from "@/features/prompt-runs/repository";
import type { RecommendationsRepository } from "@/features/recommendations/repository";
import type { ReviewRequestRecord, ReviewsRepository } from "@/features/reviews/repository";
import type { AttachCitations } from "@/features/citations/attachmentService";
import type { AIReviewOutput } from "./schemas";
import type { AIProviderInput, AIProviderResult } from "./types";

function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

export interface PersistDeps {
  reviews: ReviewsRepository;
  audit: AuditLogger;
  claims: ClaimsRepository;
  findings: FindingsRepository;
  recommendations: RecommendationsRepository;
  promptRuns: PromptRunsRepository;
  attachCitations: AttachCitations;
}

export interface AIRunPersistInput {
  user: SessionUser;
  review: ReviewRequestRecord;
  providerInput: AIProviderInput;
  providerResult: AIProviderResult;
  output: AIReviewOutput;
}

export interface AIRunPersistResult {
  review: ReviewRequestRecord;
  promptRun: PromptRunRecord;
}

export async function persistAIRun(
  deps: PersistDeps,
  input: AIRunPersistInput,
): Promise<AIRunPersistResult> {
  const { user, review, providerInput, providerResult, output } = input;

  const inputHash = sha256(JSON.stringify(providerInput));
  const resultHash = sha256(JSON.stringify(output));

  const promptRun = await deps.promptRuns.create({
    reviewRequestId: review.id,
    model: providerResult.model,
    promptVersion: providerResult.promptVersion,
    inputHash,
    resultHash,
    tokenInput: providerResult.tokenInput,
    tokenOutput: providerResult.tokenOutput,
  });

  for (const c of output.claims) {
    await deps.claims.createForReview({
      reviewRequestId: review.id,
      text: c.text,
      claimType: c.claimType,
      sourceStatus: c.sourceStatus,
      confidence: c.confidence,
    });
  }

  const findingByTitle = new Map<string, RiskFindingRecord>();
  for (const f of output.findings) {
    const finding = await deps.findings.createForReview({
      reviewRequestId: review.id,
      claimId: null,
      category: f.category,
      severity: f.severity,
      title: f.title,
      explanation: f.explanation,
      evidence: f.evidence ?? null,
      escalationRequired: f.escalationRequired,
    });
    findingByTitle.set(f.title, finding);
    await deps.attachCitations({
      id: finding.id,
      category: finding.category,
      organizationId: review.organizationId,
      reviewMode: review.mode,
      title: f.title,
      reason: f.explanation,
      matchedText: f.evidence ?? null,
    });
  }

  for (const r of output.recommendations) {
    const f = findingByTitle.get(r.findingTitle);
    if (!f) continue; // skip orphan recommendations
    await deps.recommendations.createForFinding({
      findingId: f.id,
      action: r.action,
      saferWording: r.saferWording ?? null,
      ownerRole: r.ownerRole,
    });
  }

  const updated = await deps.reviews.updateAnalysisOutcome(review.id, {
    status: "READY_FOR_REVIEW",
    riskLevel: review.riskLevel ?? "GREEN",
  });

  await deps.audit.record({
    organizationId: user.organizationId,
    actorId: user.id,
    action: "AI_REVIEW_COMPLETED",
    entityType: "ReviewRequest",
    entityId: review.id,
    metadata: {
      model: providerResult.model,
      promptVersion: providerResult.promptVersion,
      findingsCount: output.findings.length,
      promptRunId: promptRun.id,
    },
  });

  return { review: updated, promptRun };
}
