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

// Normalize a finding title for dedupe comparison: strip a leading "AI:" /
// "AI -" / "AI —" prefix, collapse whitespace, lowercase. The persisted
// title is never mutated — only the dedupe key.
export function normalizeFindingTitle(title: string): string {
  return title
    .trim()
    .replace(/^ai\s*[:\-—]\s*/i, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeEvidence(evidence: string | null | undefined): string {
  if (!evidence) return "";
  return evidence.trim().replace(/\s+/g, " ").toLowerCase();
}

// An AI finding is a duplicate of an existing rule finding when they share
// the same review, same category, same normalized title, AND (if both sides
// carry evidence) the normalized evidence overlaps. If either side has no
// evidence, the (category, normalized-title) match alone is enough.
export function isDuplicateOfExisting(
  aiFinding: {
    category: string;
    title: string;
    evidence?: string | null;
  },
  existing: RiskFindingRecord[],
): boolean {
  const normTitle = normalizeFindingTitle(aiFinding.title);
  const normEv = normalizeEvidence(aiFinding.evidence);
  for (const ex of existing) {
    if (ex.category !== aiFinding.category) continue;
    if (normalizeFindingTitle(ex.title) !== normTitle) continue;
    const exEv = normalizeEvidence(ex.evidence);
    if (!normEv || !exEv) return true;
    if (normEv === exEv) return true;
    if (normEv.includes(exEv) || exEv.includes(normEv)) return true;
  }
  return false;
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

  // Advisory artifacts come from the *already-validated and sanitised*
  // output: AIReviewOutputSchema parsed in service.ts, then
  // sanitizeAIOutputSourceReferences applied. Persisting from `output` here
  // means we never store unvalidated provider text. If the provider run
  // throws or schema validation fails, persistAIRun is not reached, so no
  // partial advisory artifacts are written.
  const promptRun = await deps.promptRuns.create({
    reviewRequestId: review.id,
    model: providerResult.model,
    promptVersion: providerResult.promptVersion,
    inputHash,
    resultHash,
    tokenInput: providerResult.tokenInput,
    tokenOutput: providerResult.tokenOutput,
    executiveSummary: output.executiveSummary,
    boundaryNotice: output.boundaryNotice,
    questionsForReviewer: output.questionsForReviewer,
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

  // Snapshot the existing rule-based findings for this review so the AI
  // pass does not create a near-duplicate row for something the deterministic
  // analyzer already surfaced. Existing findings are NOT mutated.
  const existingFindings = await deps.findings.listByReview(review.id);

  const findingByTitle = new Map<string, RiskFindingRecord>();
  for (const f of output.findings) {
    if (isDuplicateOfExisting(f, existingFindings)) {
      // Skip writing the AI finding and its citations. The corresponding
      // existing rule-based finding already covers this risk.
      continue;
    }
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
      provider: providerResult.provider,
      model: providerResult.model,
      promptVersion: providerResult.promptVersion,
      tokenInput: providerResult.tokenInput,
      tokenOutput: providerResult.tokenOutput,
      findingsCount: output.findings.length,
      promptRunId: promptRun.id,
    },
  });

  return { review: updated, promptRun };
}
