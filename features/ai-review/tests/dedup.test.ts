// AI Review Dedup v1 — when AI persistence runs after rule analysis, do not
// create a duplicate AI finding that repeats an existing rule-based finding.
//
// What is verified here:
//   - normalizeFindingTitle strips "AI:" / "AI -" / "AI —" and case/whitespace.
//   - isDuplicateOfExisting matches on (category, normalized title) and the
//     evidence overlap rule.
//   - The persistAIRun path skips duplicate AI findings (and their citations).
//   - Genuinely new AI findings (different category or different title) are
//     still persisted.
//   - PromptRun still gets exactly one row; finalDecision stays null.

import { describe, it, expect, beforeEach } from "vitest";
import {
  persistAIRun,
  normalizeFindingTitle,
  isDuplicateOfExisting,
} from "../persist";
import type { AIReviewOutput } from "../schemas";
import type { AIProviderInput, AIProviderResult } from "../types";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import type { ReviewRequestRecord } from "@/features/reviews/repository";
import type { RiskFindingRecord } from "@/features/findings/repository";
import {
  FakeCitationsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakePromptRunsRepository,
  FakeRecommendationsRepository,
  FakeReviewsRepository,
} from "@/tests/helpers/fakes";

const ORG = "org_A";
const user: SessionUser = {
  id: "u_1",
  email: "u@e.com",
  organizationId: ORG,
  role: "REVIEWER",
};

function review(overrides: Partial<ReviewRequestRecord> = {}): ReviewRequestRecord {
  const now = new Date();
  return {
    id: "rev_1",
    organizationId: ORG,
    createdById: user.id,
    title: "Test review",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    riskTolerance: null,
    inputText: "...",
    status: "READY_FOR_REVIEW",
    finalDecision: null,
    riskLevel: "YELLOW",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function existingFinding(
  overrides: Partial<RiskFindingRecord> & {
    category: string;
    title: string;
  },
): RiskFindingRecord {
  return {
    id: `find_${Math.random().toString(36).slice(2, 8)}`,
    reviewRequestId: "rev_1",
    claimId: null,
    severity: "YELLOW",
    explanation: "rule explanation",
    evidence: null,
    escalationRequired: false,
    createdAt: new Date(),
    ...overrides,
  } as RiskFindingRecord;
}

function aiOutput(
  findings: AIReviewOutput["findings"],
  recommendations: AIReviewOutput["recommendations"] = [],
): AIReviewOutput {
  return {
    executiveSummary: "ok",
    claims: [],
    findings,
    recommendations,
    questionsForReviewer: [],
    boundaryNotice:
      "This output is advisory and requires human review before publication.",
  };
}

function providerResult(output: AIReviewOutput): AIProviderResult {
  return {
    output,
    provider: "mock",
    model: "mock",
    promptVersion: "p1",
    tokenInput: 0,
    tokenOutput: 0,
  };
}

function providerInput(reviewId: string): AIProviderInput {
  return {
    reviewRequestId: reviewId,
    inputText: "...",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    ruleFindings: [],
    approvedSourceUnits: [],
  };
}

function build() {
  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const citations = new FakeCitationsRepository();
  const recommendations = new FakeRecommendationsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const audit = new InMemoryAuditLogger();

  // Stub attachCitations that records one row per call so we can assert that
  // skipped findings did not get citations.
  let attachCalls = 0;
  const attachCitations = async (f: { id: string }) => {
    attachCalls += 1;
    await citations.createForFinding({ findingId: f.id, sourceUnitId: `u_${f.id}` });
    return 1;
  };

  return {
    deps: {
      reviews,
      audit,
      claims,
      findings,
      recommendations,
      promptRuns,
      attachCitations,
    },
    reviews,
    findings,
    citations,
    promptRuns,
    audit,
    get attachCalls() {
      return attachCalls;
    },
  };
}

describe("normalizeFindingTitle", () => {
  it("strips a leading 'AI:' prefix", () => {
    expect(normalizeFindingTitle("AI: Open-ended free support")).toBe(
      "open-ended free support",
    );
  });

  it("strips 'AI -' and 'AI —' prefixes", () => {
    expect(normalizeFindingTitle("AI - Open-ended free support")).toBe(
      "open-ended free support",
    );
    expect(normalizeFindingTitle("AI — Open-ended free support")).toBe(
      "open-ended free support",
    );
  });

  it("is case-insensitive, trims, and collapses whitespace", () => {
    expect(
      normalizeFindingTitle("   ai:   Open-ended   Free  Support   "),
    ).toBe("open-ended free support");
  });

  it("leaves titles without an AI prefix unchanged (beyond case/whitespace)", () => {
    expect(normalizeFindingTitle("Open-ended free support")).toBe(
      "open-ended free support",
    );
  });
});

describe("isDuplicateOfExisting", () => {
  const ex = existingFinding({
    id: "find_existing",
    category: "COMMERCIAL",
    title: "Open-ended free support",
    evidence: "free support forever",
  });

  it("returns true on matching category + normalized title (no evidence on AI side)", () => {
    expect(
      isDuplicateOfExisting(
        { category: "COMMERCIAL", title: "AI: Open-ended free support" },
        [ex],
      ),
    ).toBe(true);
  });

  it("returns true when evidence matches exactly", () => {
    expect(
      isDuplicateOfExisting(
        {
          category: "COMMERCIAL",
          title: "AI: Open-ended free support",
          evidence: "free support forever",
        },
        [ex],
      ),
    ).toBe(true);
  });

  it("returns true when one evidence contains the other (substring overlap)", () => {
    expect(
      isDuplicateOfExisting(
        {
          category: "COMMERCIAL",
          title: "AI: Open-ended free support",
          evidence: "free support forever for enterprise customers",
        },
        [ex],
      ),
    ).toBe(true);
  });

  it("returns false when category differs", () => {
    expect(
      isDuplicateOfExisting(
        {
          category: "LEGAL",
          title: "AI: Open-ended free support",
        },
        [ex],
      ),
    ).toBe(false);
  });

  it("returns false when normalized title differs", () => {
    expect(
      isDuplicateOfExisting(
        {
          category: "COMMERCIAL",
          title: "AI: Unbounded SLA promise",
        },
        [ex],
      ),
    ).toBe(false);
  });
});

describe("persistAIRun — skips duplicate AI findings", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(async () => {
    ctx = build();
    // Seed the review and a rule-based finding that the AI pass will collide with.
    await ctx.reviews.create({
      organizationId: ORG,
      createdById: user.id,
      title: "Test review",
      mode: "PUBLIC_CLAIMS_REVIEW",
      audience: null,
      riskTolerance: null,
      inputText: "...",
      status: "READY_FOR_REVIEW",
    });
    await ctx.findings.createForReview({
      reviewRequestId: ctx.reviews.records[0].id,
      claimId: null,
      category: "COMMERCIAL",
      severity: "RED",
      title: "Open-ended free support",
      explanation: "rule explanation",
      evidence: "free support forever",
      escalationRequired: true,
    });
  });

  it("does not persist 'AI: Open-ended free support' when a rule finding already exists", async () => {
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "COMMERCIAL",
        severity: "RED",
        title: "AI: Open-ended free support",
        explanation: "Same concern as the rule.",
        evidence: "free support forever for enterprise customers",
        escalationRequired: true,
      },
    ]);
    const findingsBefore = ctx.findings.records.length;
    const citationsBefore = ctx.citations.records.length;

    await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    expect(ctx.findings.records.length).toBe(findingsBefore);
    expect(ctx.citations.records.length).toBe(citationsBefore);
    // No row whose title starts with "AI:" got created.
    expect(
      ctx.findings.records.some((f) => /^AI:/i.test(f.title)),
    ).toBe(false);
  });

  it("still persists an AI finding whose category differs from the rule finding", async () => {
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "LEGAL",
        severity: "RED",
        title: "AI: Open-ended free support",
        explanation: "Different category.",
        evidence: "free support forever",
        escalationRequired: true,
      },
    ]);

    await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    expect(
      ctx.findings.records.find(
        (f) =>
          f.category === "LEGAL" && f.title === "AI: Open-ended free support",
      ),
    ).toBeDefined();
  });

  it("still persists an AI finding whose title differs from the rule finding", async () => {
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "COMMERCIAL",
        severity: "YELLOW",
        title: "AI: Unbounded SLA promise",
        explanation: "Different title.",
        evidence: "free support forever",
        escalationRequired: false,
      },
    ]);

    await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    expect(
      ctx.findings.records.find(
        (f) => f.title === "AI: Unbounded SLA promise",
      ),
    ).toBeDefined();
  });

  it("skipped duplicate does not block other non-duplicate AI findings in the same run", async () => {
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "COMMERCIAL",
        severity: "RED",
        title: "AI: Open-ended free support", // duplicate → skipped
        explanation: "dup",
        evidence: "free support forever",
        escalationRequired: true,
      },
      {
        category: "MISLEADING_CLAIM",
        severity: "YELLOW",
        title: "AI: Marketing superlative",
        explanation: "new",
        evidence: "the very best",
        escalationRequired: false,
      },
    ]);

    await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    const aiRows = ctx.findings.records.filter((f) => /^AI:/.test(f.title));
    expect(aiRows.length).toBe(1);
    expect(aiRows[0].title).toBe("AI: Marketing superlative");
  });

  it("still creates exactly one PromptRun and does not write finalDecision", async () => {
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "COMMERCIAL",
        severity: "RED",
        title: "AI: Open-ended free support",
        explanation: "dup",
        evidence: "free support forever",
        escalationRequired: true,
      },
    ]);

    const { review: updated } = await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    expect(ctx.promptRuns.records.length).toBe(1);
    expect(updated.finalDecision).toBeNull();
  });

  it("rule-based finding is not modified by the AI pass", async () => {
    const ruleFinding = ctx.findings.records[0];
    const snapshot = JSON.parse(JSON.stringify(ruleFinding));
    const reviewRecord = review({ id: ctx.reviews.records[0].id });
    const output = aiOutput([
      {
        category: "COMMERCIAL",
        severity: "RED",
        title: "AI: Open-ended free support",
        explanation: "dup",
        evidence: "free support forever",
        escalationRequired: true,
      },
    ]);

    await persistAIRun(ctx.deps, {
      user,
      review: reviewRecord,
      providerInput: providerInput(reviewRecord.id),
      providerResult: providerResult(output),
      output,
    });

    const after = ctx.findings.records.find((f) => f.id === ruleFinding.id);
    expect(after).toBeDefined();
    expect(after).toEqual(ruleFinding);
    expect(after!.title).toBe(snapshot.title);
    expect(after!.category).toBe(snapshot.category);
  });
});

describe("persist module — no AI provider import, no fetch()", () => {
  it("source contains neither a provider SDK import nor a fetch() call", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const file = path.resolve(__dirname, "..", "persist.ts");
    const src = fs.readFileSync(file, "utf8");
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });
});
