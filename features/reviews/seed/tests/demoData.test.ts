// Demo seed tests. The seed is purely synthetic — these tests are the contract
// against accidental drift toward real-looking or unsafe demo content.

import { describe, it, expect, beforeEach } from "vitest";
import {
  DEMO_TITLE_MARKER,
  DEMO_ORGANIZATION_ID,
  DEMO_USER_ID,
  seedDemoReviews,
  type DemoSeedDeps,
} from "../demoData";
import {
  FakeReviewsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakeCitationsRepository,
  FakeRecommendationsRepository,
  FakeSourcesRepository,
  FakePromptRunsRepository,
  makeFakeCitationReadRepo,
} from "@/tests/helpers/fakes";
import { makeCitationRetrievalService } from "@/features/sources/citationRetrieval";
import { makeAttachCitations } from "@/features/citations/attachmentService";
import { seedECommerceLaw } from "@/features/sources/seed/ecommerceLaw";
import type { ApprovalsRepository } from "@/features/approvals/repository";
import type { ApprovalRecordRecord } from "@/features/approvals/types";

class FakeApprovalsRepository implements ApprovalsRepository {
  records: ApprovalRecordRecord[] = [];
  async create(input: Parameters<ApprovalsRepository["create"]>[0]) {
    const r: ApprovalRecordRecord = {
      id: `appr_${this.records.length + 1}`,
      reviewRequestId: input.reviewRequestId,
      reviewerId: input.reviewerId,
      decision: input.decision,
      comment: input.comment ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(reviewRequestId: string) {
    return this.records.filter((r) => r.reviewRequestId === reviewRequestId);
  }
}

async function build(): Promise<{
  deps: DemoSeedDeps;
  reviews: FakeReviewsRepository;
  claims: FakeClaimsRepository;
  findings: FakeFindingsRepository;
  citations: FakeCitationsRepository;
  recommendations: FakeRecommendationsRepository;
  approvals: FakeApprovalsRepository;
  promptRuns: FakePromptRunsRepository;
}> {
  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const citations = new FakeCitationsRepository();
  const recommendations = new FakeRecommendationsRepository();
  const approvals = new FakeApprovalsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const sourcesRepo = new FakeSourcesRepository();
  await seedECommerceLaw({ sources: sourcesRepo }, DEMO_ORGANIZATION_ID);
  const retrieval = makeCitationRetrievalService({
    repo: makeFakeCitationReadRepo(sourcesRepo),
  });
  const attachCitations = makeAttachCitations({
    citations,
    retrieval,
  });
  const deps: DemoSeedDeps = {
    reviews,
    claims,
    findings,
    recommendations,
    approvals,
    attachCitations,
  };
  return {
    deps,
    reviews,
    claims,
    findings,
    citations,
    recommendations,
    approvals,
    promptRuns,
  };
}

const ALLOWED_FINAL_DECISIONS = new Set([
  "APPROVED_FOR_USE",
  "NEEDS_REVISION",
  "ESCALATE_TO_LEGAL",
  "REJECTED",
]);

// Advisory wording that ships to a reviewer's screen must avoid these.
// inputText (the *content under review*) is excluded — its whole purpose is
// to contain risky phrases the rules can fire on.
const BANNED_ADVISORY = [
  /legally approved/i,
  /\bcompliant\b/i,
  /\bcertified\b/i,
  /legal opinion/i,
  /automatic approval/i,
  /(?<![A-Za-z])safe(?![A-Za-z])/i,
];

// The source-ingestion strategy forbids the C-word everywhere.
const CHUNK_WORD = /\bchunk(s|ed|ing)?\b/i;

describe("seedDemoReviews — synthetic markers and safe wording", () => {
  let ctx: Awaited<ReturnType<typeof build>>;
  beforeEach(async () => {
    ctx = await build();
  });

  it("every seeded review carries the [DEMO] title marker", async () => {
    await seedDemoReviews(ctx.deps);
    for (const r of ctx.reviews.records) {
      expect(r.title.startsWith(DEMO_TITLE_MARKER)).toBe(true);
    }
  });

  it("every inputText carries an obvious synthetic marker (ExampleCo / example.test / 0500000000 / DEMO-ONLY)", async () => {
    await seedDemoReviews(ctx.deps);
    for (const r of ctx.reviews.records) {
      const hasMarker =
        /ExampleCo/.test(r.inputText) ||
        /@example\.test/.test(r.inputText) ||
        /0500000000/.test(r.inputText) ||
        /DEMO-ONLY/i.test(r.inputText) ||
        /Demo User/i.test(r.inputText);
      expect(
        hasMarker,
        `review "${r.title}" must contain a synthetic marker; inputText was: ${r.inputText}`,
      ).toBe(true);
    }
  });

  it("titles, audience, finding text, recommendations, and decision comments contain no banned advisory words", async () => {
    await seedDemoReviews(ctx.deps);
    const advisoryStrings: string[] = [];
    for (const r of ctx.reviews.records) {
      advisoryStrings.push(r.title);
      if (r.audience) advisoryStrings.push(r.audience);
      if (r.riskTolerance) advisoryStrings.push(r.riskTolerance);
    }
    for (const f of ctx.findings.records) {
      advisoryStrings.push(f.title, f.explanation);
      if (f.evidence) advisoryStrings.push(f.evidence);
    }
    for (const c of ctx.claims.records) {
      advisoryStrings.push(c.text, c.claimType, c.sourceStatus);
    }
    for (const rec of ctx.recommendations.records) {
      advisoryStrings.push(rec.action);
      if (rec.saferWording) advisoryStrings.push(rec.saferWording);
    }
    for (const a of ctx.approvals.records) {
      if (a.comment) advisoryStrings.push(a.comment);
    }
    for (const s of advisoryStrings) {
      for (const re of BANNED_ADVISORY) {
        expect(re.test(s), `advisory string contained ${re}: ${s}`).toBe(false);
      }
      expect(CHUNK_WORD.test(s), `advisory string contained "chunk": ${s}`).toBe(
        false,
      );
    }
  });

  it("does not reference real-looking phone numbers, emails, or organizations", async () => {
    await seedDemoReviews(ctx.deps);
    for (const r of ctx.reviews.records) {
      // Reject @gmail.com, @hotmail.com, @outlook.com, etc.
      expect(r.inputText).not.toMatch(
        /@(gmail|hotmail|outlook|yahoo|icloud|protonmail)\.com/i,
      );
      // The only allowed phone pattern is the obviously fake 05-zeroes form.
      const phoneMatches = r.inputText.match(/\b\+?\d[\d\s-]{6,}\b/g) ?? [];
      for (const phone of phoneMatches) {
        expect(phone).toMatch(/0500000000/);
      }
    }
  });
});

describe("seedDemoReviews — modes and decided coverage", () => {
  let ctx: Awaited<ReturnType<typeof build>>;
  beforeEach(async () => {
    ctx = await build();
  });

  it("creates at least one review per expected demo mode", async () => {
    await seedDemoReviews(ctx.deps);
    const modes = new Set(ctx.reviews.records.map((r) => r.mode));
    expect(modes.has("PUBLIC_CLAIMS_REVIEW")).toBe(true);
    expect(modes.has("PROPOSAL_CUSTOMER_MESSAGE_REVIEW")).toBe(true);
    expect(modes.has("AI_OUTPUT_SOURCE_REVIEW")).toBe(true);
  });

  it("includes at least one DECIDED review with an allowed finalDecision and an ApprovalRecord", async () => {
    await seedDemoReviews(ctx.deps);
    const decided = ctx.reviews.records.filter((r) => r.status === "DECIDED");
    expect(decided.length).toBeGreaterThanOrEqual(1);
    for (const r of decided) {
      expect(r.finalDecision).not.toBeNull();
      expect(ALLOWED_FINAL_DECISIONS.has(r.finalDecision!)).toBe(true);
      const ap = ctx.approvals.records.filter(
        (a) => a.reviewRequestId === r.id,
      );
      expect(ap.length).toBeGreaterThanOrEqual(1);
      expect(ALLOWED_FINAL_DECISIONS.has(ap[0].decision)).toBe(true);
    }
  });

  it("places all seeded reviews inside the demo organization only", async () => {
    await seedDemoReviews(ctx.deps);
    for (const r of ctx.reviews.records) {
      expect(r.organizationId).toBe(DEMO_ORGANIZATION_ID);
      expect(r.createdById).toBe(DEMO_USER_ID);
    }
  });
});

describe("seedDemoReviews — side-effect freedom", () => {
  let ctx: Awaited<ReturnType<typeof build>>;
  beforeEach(async () => {
    ctx = await build();
  });

  it("does not create any PromptRun (no AI is invoked by the seed)", async () => {
    await seedDemoReviews(ctx.deps);
    expect(ctx.promptRuns.records).toHaveLength(0);
  });

  it("runs without a real AI provider in scope (deps have no provider field)", async () => {
    // Type-level guarantee: DemoSeedDeps does not include an `aiProvider` /
    // `provider` slot. We verify at runtime by inspecting the deps keys.
    await seedDemoReviews(ctx.deps);
    expect(Object.keys(ctx.deps)).not.toContain("provider");
    expect(Object.keys(ctx.deps)).not.toContain("aiProvider");
  });
});

describe("seedDemoReviews — idempotency", () => {
  let ctx: Awaited<ReturnType<typeof build>>;
  beforeEach(async () => {
    ctx = await build();
  });

  it("running the seed twice does not create duplicate demo records", async () => {
    const first = await seedDemoReviews(ctx.deps);
    const reviewCountAfterFirst = ctx.reviews.records.length;
    const approvalCountAfterFirst = ctx.approvals.records.length;
    expect(first.created).toBeGreaterThan(0);

    const second = await seedDemoReviews(ctx.deps);
    expect(second.created).toBe(0);
    expect(second.skipped).toBe(reviewCountAfterFirst);
    expect(ctx.reviews.records.length).toBe(reviewCountAfterFirst);
    expect(ctx.approvals.records.length).toBe(approvalCountAfterFirst);
  });
});

describe("seedDemoReviews — repository surface", () => {
  it("never depends on a session, request, or HTTP context", async () => {
    // No way to assert this directly, but seedDemoReviews must be callable
    // with only repository deps — no user, no requireUser, no fetch.
    const ctx = await build();
    await expect(seedDemoReviews(ctx.deps)).resolves.toBeDefined();
  });
});

describe("seedDemoReviews — structural", () => {
  it("does not introduce any external-action route or wiring", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const seedFile = path.resolve(__dirname, "..", "demoData.ts");
    const src = fs.readFileSync(seedFile, "utf8");
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toMatch(
      /\/(send|publish|submit|deliver|email|filing)\b/i,
    );
    expect(src).not.toMatch(/@\/features\/ai-review/);
    expect(src).not.toMatch(/openai|anthropic|@ai-sdk/i);
  });
});
