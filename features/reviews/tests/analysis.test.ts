import { describe, it, expect, beforeEach } from "vitest";
import { makeReviewsService } from "../service";
import type { ReviewRequestRecord, ReviewsRepository } from "../repository";
import type {
  ClaimRecord,
  ClaimsRepository,
  CreateClaimInput,
} from "@/features/claims/repository";
import type {
  CreateFindingInput,
  FindingsRepository,
  RiskFindingRecord,
} from "@/features/findings/repository";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import { riskRulesService } from "@/features/risk-rules/service";
import { noopAttachCitations } from "@/features/citations/attachmentService";

class FakeReviewsRepository implements ReviewsRepository {
  records: ReviewRequestRecord[] = [];
  private n = 0;
  async create(input: Parameters<ReviewsRepository["create"]>[0]) {
    this.n += 1;
    const r: ReviewRequestRecord = {
      id: `rev_${this.n}`,
      organizationId: input.organizationId,
      createdById: input.createdById,
      title: input.title,
      mode: input.mode,
      audience: input.audience ?? null,
      riskTolerance: input.riskTolerance ?? null,
      inputText: input.inputText,
      status: input.status,
      finalDecision: null,
      riskLevel: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByOrg({ organizationId }: { organizationId: string }) {
    return this.records.filter((r) => r.organizationId === organizationId);
  }
  async findByIdInOrg(id: string, organizationId: string) {
    return (
      this.records.find((r) => r.id === id && r.organizationId === organizationId) ??
      null
    );
  }
  async listByStatusInOrg(
    organizationId: string,
    status: ReviewRequestRecord["status"],
  ) {
    return this.records.filter(
      (r) => r.organizationId === organizationId && r.status === status,
    );
  }
  async updateAnalysisOutcome(
    id: string,
    patch: { status: ReviewRequestRecord["status"]; riskLevel: ReviewRequestRecord["riskLevel"] },
  ) {
    const r = this.records.find((x) => x.id === id);
    if (!r) throw new Error("not found");
    r.status = patch.status;
    r.riskLevel = patch.riskLevel;
    r.updatedAt = new Date();
    return r;
  }
  async updateDecision(
    id: string,
    patch: {
      finalDecision: NonNullable<ReviewRequestRecord["finalDecision"]>;
      status: ReviewRequestRecord["status"];
    },
  ) {
    const r = this.records.find((x) => x.id === id);
    if (!r) throw new Error("not found");
    r.finalDecision = patch.finalDecision;
    r.status = patch.status;
    r.updatedAt = new Date();
    return r;
  }
  async getDashboardCountsInOrg(organizationId: string) {
    const inOrg = this.records.filter((r) => r.organizationId === organizationId);
    return {
      total: inOrg.length,
      readyForReview: inOrg.filter((r) => r.status === "READY_FOR_REVIEW").length,
      decided: inOrg.filter((r) => r.status === "DECIDED").length,
      highRisk: inOrg.filter(
        (r) => r.riskLevel === "RED" || r.riskLevel === "BLACK",
      ).length,
    };
  }
}

class FakeClaimsRepository implements ClaimsRepository {
  records: ClaimRecord[] = [];
  private n = 0;
  async createForReview(input: CreateClaimInput) {
    this.n += 1;
    const r: ClaimRecord = {
      id: `claim_${this.n}`,
      reviewRequestId: input.reviewRequestId,
      text: input.text,
      claimType: input.claimType,
      sourceStatus: input.sourceStatus,
      confidence: input.confidence ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(rid: string) {
    return this.records.filter((r) => r.reviewRequestId === rid);
  }
}

class FakeFindingsRepository implements FindingsRepository {
  records: RiskFindingRecord[] = [];
  private n = 0;
  async createForReview(input: CreateFindingInput) {
    this.n += 1;
    const r: RiskFindingRecord = {
      id: `find_${this.n}`,
      reviewRequestId: input.reviewRequestId,
      claimId: input.claimId ?? null,
      category: input.category,
      severity: input.severity,
      title: input.title,
      explanation: input.explanation,
      evidence: input.evidence ?? null,
      escalationRequired: input.escalationRequired,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(reviewRequestId: string) {
    return this.records.filter((r) => r.reviewRequestId === reviewRequestId);
  }
}

const base: SessionUser = {
  id: "u_1",
  email: "u@e.com",
  organizationId: "org_A",
  role: "CONTRIBUTOR",
};

const cleanInput = {
  title: "Clean newsletter",
  mode: "PUBLIC_CLAIMS_REVIEW" as const,
  inputText: "Quarterly community newsletter about gardening and upcoming events.",
};

const redInput = {
  title: "Marketing claim",
  mode: "PUBLIC_CLAIMS_REVIEW" as const,
  inputText: "Our service is 100% compliant and we will deliver in 3 days.",
};

const privacyInput = {
  title: "Internal note",
  mode: "PUBLIC_CLAIMS_REVIEW" as const,
  inputText: "Please share the customer phone number with the team.",
};

function build() {
  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const audit = new InMemoryAuditLogger();
  const svc = makeReviewsService({
    reviews,
    audit,
    claims,
    findings,
    analyzer: riskRulesService,
    attachCitations: noopAttachCitations,
  });
  return { svc, reviews, claims, findings, audit };
}

describe("reviewsService.analyzeReviewForUser", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("clean text: status READY_FOR_REVIEW, riskLevel GREEN, no findings", async () => {
    const r = await ctx.svc.createReviewRequest(base, cleanInput);
    const result = await ctx.svc.analyzeReviewForUser(base, r.id);
    expect(result.review.status).toBe("READY_FOR_REVIEW");
    expect(result.review.riskLevel).toBe("GREEN");
    expect(result.findings).toEqual([]);
    expect(result.claims).toEqual([]);
  });

  it("sets riskLevel to the highest severity found", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    const result = await ctx.svc.analyzeReviewForUser(base, r.id);
    expect(result.review.riskLevel).toBe("RED");
    expect(result.review.status).toBe("READY_FOR_REVIEW");
  });

  it("creates Claim and RiskFinding records for each rule hit", async () => {
    const r = await ctx.svc.createReviewRequest(base, privacyInput);
    const result = await ctx.svc.analyzeReviewForUser(base, r.id);
    expect(ctx.claims.records.length).toBeGreaterThan(0);
    expect(ctx.findings.records.length).toBe(result.findings.length);
    const f = ctx.findings.records[0];
    expect(f.reviewRequestId).toBe(r.id);
    expect(f.category).toBe("PRIVACY_CONFIDENTIALITY");
    expect(f.severity).toBe("RED");
    expect(f.escalationRequired).toBe(true);
    expect(f.claimId).toBeTruthy();
  });

  it("writes a REVIEW_REQUEST_ANALYZED audit event", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    await ctx.svc.analyzeReviewForUser(base, r.id);
    const analyzed = ctx.audit.events.find(
      (e) => e.action === "REVIEW_REQUEST_ANALYZED",
    );
    expect(analyzed).toBeDefined();
    expect(analyzed?.entityType).toBe("ReviewRequest");
    expect(analyzed?.entityId).toBe(r.id);
  });

  it("does not write a PROMPT_RUN_RECORDED audit event", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    await ctx.svc.analyzeReviewForUser(base, r.id);
    expect(
      ctx.audit.events.find((e) => e.action === "PROMPT_RUN_RECORDED"),
    ).toBeUndefined();
  });

  it("rejects cross-organization analyze with NOT_FOUND", async () => {
    const r = await ctx.svc.createReviewRequest(
      { ...base, organizationId: "org_B" },
      redInput,
    );
    const intruder: SessionUser = { ...base, organizationId: "org_A" };
    await expect(ctx.svc.analyzeReviewForUser(intruder, r.id)).rejects.toThrow(
      "NOT_FOUND",
    );
    expect(ctx.findings.records).toEqual([]);
    expect(ctx.claims.records).toEqual([]);
  });

  it("VIEWER cannot run analysis", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    const viewer: SessionUser = { ...base, role: "VIEWER" };
    await expect(ctx.svc.analyzeReviewForUser(viewer, r.id)).rejects.toThrow(
      "FORBIDDEN_ROLE",
    );
    expect(ctx.findings.records).toEqual([]);
  });

  it.each(["CONTRIBUTOR", "REVIEWER", "ADMIN"] as const)(
    "%s can run analysis",
    async (role) => {
      const r = await ctx.svc.createReviewRequest(base, redInput);
      const user: SessionUser = { ...base, role };
      const result = await ctx.svc.analyzeReviewForUser(user, r.id);
      expect(result.review.status).toBe("READY_FOR_REVIEW");
    },
  );
});

describe("reviewsService.analyzeReviewForUser — only DRAFT may be analyzed", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("DRAFT review can be analyzed", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    expect(r.status).toBe("DRAFT");
    const result = await ctx.svc.analyzeReviewForUser(base, r.id);
    expect(result.review.status).toBe("READY_FOR_REVIEW");
  });

  it.each(["READY_FOR_REVIEW", "DECIDED", "ARCHIVED"] as const)(
    "%s review cannot be re-analyzed",
    async (status) => {
      const r = await ctx.svc.createReviewRequest(base, redInput);
      // Mutate fake repo state to the target status.
      ctx.reviews.records[0].status = status;
      await expect(ctx.svc.analyzeReviewForUser(base, r.id)).rejects.toThrow(
        "REVIEW_NOT_DRAFT",
      );
    },
  );

  it("rejected re-analysis writes no claims, no findings, no AUDIT", async () => {
    const r = await ctx.svc.createReviewRequest(base, redInput);
    // First analyze (DRAFT → READY_FOR_REVIEW): legitimate writes happen.
    await ctx.svc.analyzeReviewForUser(base, r.id);
    const claimsAfterFirst = ctx.claims.records.length;
    const findingsAfterFirst = ctx.findings.records.length;
    const analyzedEventsAfterFirst = ctx.audit.events.filter(
      (e) => e.action === "REVIEW_REQUEST_ANALYZED",
    ).length;

    // Second analyze must be rejected and must not add anything.
    await expect(ctx.svc.analyzeReviewForUser(base, r.id)).rejects.toThrow(
      "REVIEW_NOT_DRAFT",
    );

    expect(ctx.claims.records).toHaveLength(claimsAfterFirst);
    expect(ctx.findings.records).toHaveLength(findingsAfterFirst);
    expect(
      ctx.audit.events.filter((e) => e.action === "REVIEW_REQUEST_ANALYZED"),
    ).toHaveLength(analyzedEventsAfterFirst);
  });
});
