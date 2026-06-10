import { describe, it, expect, beforeEach } from "vitest";
import { makeReportsService } from "../service";
import type { ApprovalsRepository } from "@/features/approvals/repository";
import type { ApprovalRecordRecord } from "@/features/approvals/types";
import {
  FakeReviewsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakeCitationsRepository,
  FakeRecommendationsRepository,
  FakeSourcesRepository,
  FakePromptRunsRepository,
} from "@/tests/helpers/fakes";
import { makeCitationsService } from "@/features/citations/service";
import type { SessionUser, UserRole } from "@/lib/auth/session";
import type { ReviewRequestRecord } from "@/features/reviews/types";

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

const ORG = "org_A";
const OTHER_ORG = "org_B";

function userWith(role: UserRole, organizationId = ORG): SessionUser {
  return { id: `u_${role}`, email: `${role}@x`, organizationId, role };
}

function build() {
  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const citations = new FakeCitationsRepository();
  const sources = new FakeSourcesRepository();
  const recommendations = new FakeRecommendationsRepository();
  const approvals = new FakeApprovalsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const citationsService = makeCitationsService({ citations, sources });
  const svc = makeReportsService({
    reviews,
    claims,
    findings,
    recommendations,
    approvals,
    listEnrichedCitationsForFinding: (id) => citationsService.listForFinding(id),
  });
  return {
    svc,
    reviews,
    claims,
    findings,
    citations,
    sources,
    recommendations,
    approvals,
    promptRuns,
  };
}

async function seedReview(
  reviews: FakeReviewsRepository,
  opts: {
    status: ReviewRequestRecord["status"];
    organizationId?: string;
    createdById?: string;
    finalDecision?: ReviewRequestRecord["finalDecision"];
    title?: string;
    riskLevel?: ReviewRequestRecord["riskLevel"];
  },
) {
  const r = await reviews.create({
    organizationId: opts.organizationId ?? ORG,
    createdById: opts.createdById ?? "u_creator",
    title: opts.title ?? "Q1 launch email",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    riskTolerance: null,
    inputText: "body",
    status: "DRAFT",
  });
  if (opts.status !== "DRAFT") {
    await reviews.updateAnalysisOutcome(r.id, {
      status: opts.status,
      riskLevel: opts.riskLevel ?? "YELLOW",
    });
  }
  if (opts.finalDecision) {
    await reviews.updateDecision(r.id, {
      finalDecision: opts.finalDecision,
      status: "DECIDED",
    });
  }
  return r;
}

describe("reportsService.getReportForUser — org isolation", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("returns the report for a review in the caller's organization", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report).not.toBeNull();
    expect(report!.review.id).toBe(r.id);
    expect(report!.review.organizationId).toBe(ORG);
  });

  it("returns null for cross-organization access (no existence leak)", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER", ORG), r.id);
    expect(report).toBeNull();
  });
});

// Report access policy (Step 9 hardening):
//   ADMIN     — any review in their organization.
//   REVIEWER  — any review in their organization.
//   CONTRIBUTOR — only reviews they themselves created (same org).
//   VIEWER    — no report access in the MVP (reports surface submitted
//               content, findings, citations, and decisions).
// Cross-organization access always returns null — no existence leak.
describe("reportsService.getReportForUser — access policy", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("ADMIN can view a same-org report regardless of author", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      createdById: "u_someone_else",
    });
    const report = await ctx.svc.getReportForUser(userWith("ADMIN"), r.id);
    expect(report).not.toBeNull();
  });

  it("ADMIN cannot view a cross-org report", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
    });
    const report = await ctx.svc.getReportForUser(
      userWith("ADMIN", ORG),
      r.id,
    );
    expect(report).toBeNull();
  });

  it("REVIEWER can view a same-org report regardless of author", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      createdById: "u_someone_else",
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report).not.toBeNull();
  });

  it("REVIEWER cannot view a cross-org report", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
    });
    const report = await ctx.svc.getReportForUser(
      userWith("REVIEWER", ORG),
      r.id,
    );
    expect(report).toBeNull();
  });

  it("CONTRIBUTOR can view their own same-org report", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      createdById: "u_CONTRIBUTOR",
    });
    const report = await ctx.svc.getReportForUser(
      userWith("CONTRIBUTOR"),
      r.id,
    );
    expect(report).not.toBeNull();
  });

  it("CONTRIBUTOR cannot view another user's same-org report", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      createdById: "u_someone_else",
    });
    const report = await ctx.svc.getReportForUser(
      userWith("CONTRIBUTOR"),
      r.id,
    );
    expect(report).toBeNull();
  });

  it("CONTRIBUTOR cannot view a cross-org report (even if they share an id)", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
      createdById: "u_CONTRIBUTOR",
    });
    const report = await ctx.svc.getReportForUser(
      userWith("CONTRIBUTOR", ORG),
      r.id,
    );
    expect(report).toBeNull();
  });

  it("VIEWER cannot view a same-org report", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const report = await ctx.svc.getReportForUser(userWith("VIEWER"), r.id);
    expect(report).toBeNull();
  });

  it("VIEWER cannot view a cross-org report", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
    });
    const report = await ctx.svc.getReportForUser(
      userWith("VIEWER", ORG),
      r.id,
    );
    expect(report).toBeNull();
  });
});

describe("reportsService.getReportForUser — denial has no side effects", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("VIEWER denial does not mutate review state or create records", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.svc.getReportForUser(userWith("VIEWER"), r.id);
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.status).toBe("READY_FOR_REVIEW");
    expect(stored.finalDecision).toBeNull();
    expect(ctx.approvals.records).toHaveLength(0);
    expect(ctx.promptRuns.records).toHaveLength(0);
  });

  it("CONTRIBUTOR denial (not own review) does not mutate review state or create records", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      createdById: "u_someone_else",
    });
    await ctx.svc.getReportForUser(userWith("CONTRIBUTOR"), r.id);
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.status).toBe("READY_FOR_REVIEW");
    expect(stored.finalDecision).toBeNull();
    expect(ctx.approvals.records).toHaveLength(0);
    expect(ctx.promptRuns.records).toHaveLength(0);
  });

  it("cross-org denial does not mutate the foreign review", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      organizationId: OTHER_ORG,
    });
    await ctx.svc.getReportForUser(userWith("ADMIN", ORG), r.id);
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.status).toBe("READY_FOR_REVIEW");
    expect(stored.finalDecision).toBeNull();
    expect(stored.organizationId).toBe(OTHER_ORG);
  });
});

describe("reportsService.getReportForUser — human decision section", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("READY_FOR_REVIEW review reports no recorded final decision", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report!.finalDecision).toBeNull();
    expect(report!.finalDecisionLabel).toBeNull();
    expect(report!.decisions).toEqual([]);
  });

  it.each([
    ["APPROVED_FOR_USE", "Approved for internal use"],
    ["NEEDS_REVISION", "Needs revision"],
    ["ESCALATE_TO_LEGAL", "Escalate for expert review"],
    ["REJECTED", "Do not use"],
  ] as const)(
    "DECIDED review with %s carries the safe label %s",
    async (decision, label) => {
      const r = await seedReview(ctx.reviews, {
        status: "DECIDED",
        finalDecision: decision,
      });
      await ctx.approvals.create({
        reviewRequestId: r.id,
        reviewerId: "u_REVIEWER",
        decision,
        comment: null,
      });
      const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
      expect(report!.finalDecision).toBe(decision);
      expect(report!.finalDecisionLabel).toBe(label);
      expect(report!.decisions).toHaveLength(1);
    },
  );
});

describe("reportsService.getReportForUser — claims/findings/citations", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("includes claims and findings attached to the review", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.claims.createForReview({
      reviewRequestId: r.id,
      text: "We are the #1 provider.",
      claimType: "FACTUAL",
      sourceStatus: "UNSOURCED",
      confidence: null,
    });
    await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "MISLEADING_CLAIM",
      severity: "RED",
      title: "Unsupported superlative",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report!.claims).toHaveLength(1);
    expect(report!.findings).toHaveLength(1);
    expect(report!.findings[0].finding.severity).toBe("RED");
  });

  it("includes attached source citations on findings", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const ps = await ctx.sources.createPolicySource({
      organizationId: ORG,
      sourceKey: "sa-ecommerce-law",
      name: "Saudi E-Commerce Law",
      jurisdiction: "SA",
      publisher: null,
      version: null,
      effectiveDate: null,
      sourceUrl: null,
      profile: null,
    });
    const unit = await ctx.sources.createSourceUnit({
      policySourceId: ps.id,
      unitKey: "art-5",
      unitLabel: "Art. 5",
      title: "Privacy of consumer data",
      text: "...",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      pageStart: null,
      pageEnd: null,
      topicTags: [],
      isGlobalContext: false,
      approvalStatus: "APPROVED",
    });
    const f = await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      title: "PII risk",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    await ctx.citations.createForFinding({
      findingId: f.id,
      sourceUnitId: unit.id,
      quote: null,
      relevanceNote: null,
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report!.findings[0].citations).toHaveLength(1);
    expect(report!.findings[0].citations[0].unit.unitLabel).toBe("Art. 5");
    expect(report!.findings[0].citations[0].unit.legalWeight).toBe("BINDING");
  });

  it("marks findings with no attached citations honestly (empty array)", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "COMMERCIAL",
      severity: "GREEN",
      title: "minor",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report!.findings[0].citations).toEqual([]);
  });

  it("includes recommendations attached to a finding", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const f = await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "MISLEADING_CLAIM",
      severity: "YELLOW",
      title: "Vague claim",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    await ctx.recommendations.createForFinding({
      findingId: f.id,
      action: "REWORD",
      saferWording: "Among the leading providers in the region.",
      ownerRole: "AUTHOR",
    });
    const report = await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(report!.findings[0].recommendations).toHaveLength(1);
    expect(report!.findings[0].recommendations[0].saferWording).toMatch(/leading/);
  });
});

describe("reportsService.getReportForUser — no side effects", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("does not mutate ReviewRequest.finalDecision", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    const before = ctx.reviews.records.find((x) => x.id === r.id)!.finalDecision;
    await ctx.svc.getReportForUser(userWith("ADMIN"), r.id);
    const after = ctx.reviews.records.find((x) => x.id === r.id)!.finalDecision;
    expect(before).toBeNull();
    expect(after).toBeNull();
  });

  it("does not mutate ReviewRequest.status", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.svc.getReportForUser(userWith("ADMIN"), r.id);
    const after = ctx.reviews.records.find((x) => x.id === r.id)!.status;
    expect(after).toBe("READY_FOR_REVIEW");
  });

  it("does not create a PromptRun", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(ctx.promptRuns.records).toHaveLength(0);
  });

  it("does not create an ApprovalRecord", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW" });
    await ctx.svc.getReportForUser(userWith("REVIEWER"), r.id);
    expect(ctx.approvals.records).toHaveLength(0);
  });
});
