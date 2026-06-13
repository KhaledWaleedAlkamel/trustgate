import { describe, it, expect, beforeEach } from "vitest";
import { makeAIReviewService } from "../service";
import type { AIProvider, AIProviderInput, AIProviderResult } from "../types";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import type {
  ReviewRequestRecord,
  ReviewsRepository,
} from "@/features/reviews/repository";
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
import type {
  CreatePromptRunInput,
  PromptRunRecord,
  PromptRunsRepository,
} from "@/features/prompt-runs/repository";
import type {
  CreateRecommendationInput,
  RecommendationRecord,
  RecommendationsRepository,
} from "@/features/recommendations/repository";
import type { CitationRetrievalService } from "@/features/sources/citationRetrieval";

// ── Fakes ───────────────────────────────────────────────────────────────────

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
  async listByStatusInOrg(
    organizationId: string,
    status: ReviewRequestRecord["status"],
  ) {
    return this.records.filter(
      (r) => r.organizationId === organizationId && r.status === status,
    );
  }
  async findByIdInOrg(id: string, organizationId: string) {
    return this.records.find((r) => r.id === id && r.organizationId === organizationId) ?? null;
  }
  async updateAnalysisOutcome(
    id: string,
    patch: { status: ReviewRequestRecord["status"]; riskLevel: ReviewRequestRecord["riskLevel"] },
  ) {
    const r = this.records.find((x) => x.id === id);
    if (!r) throw new Error("not found");
    r.status = patch.status;
    r.riskLevel = patch.riskLevel;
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

class FakePromptRunsRepository implements PromptRunsRepository {
  records: PromptRunRecord[] = [];
  private n = 0;
  async create(input: CreatePromptRunInput) {
    this.n += 1;
    const r: PromptRunRecord = {
      id: `pr_${this.n}`,
      reviewRequestId: input.reviewRequestId,
      model: input.model,
      promptVersion: input.promptVersion,
      inputHash: input.inputHash,
      resultHash: input.resultHash,
      tokenInput: input.tokenInput,
      tokenOutput: input.tokenOutput,
      executiveSummary: input.executiveSummary ?? null,
      boundaryNotice: input.boundaryNotice ?? null,
      questionsForReviewer: input.questionsForReviewer ?? [],
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(reviewRequestId: string) {
    return this.records.filter((r) => r.reviewRequestId === reviewRequestId);
  }
}

class FakeRecommendationsRepository implements RecommendationsRepository {
  records: RecommendationRecord[] = [];
  private n = 0;
  async createForFinding(input: CreateRecommendationInput) {
    this.n += 1;
    const r: RecommendationRecord = {
      id: `rec_${this.n}`,
      findingId: input.findingId,
      action: input.action,
      saferWording: input.saferWording ?? null,
      ownerRole: input.ownerRole,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByFinding(findingId: string) {
    return this.records.filter((r) => r.findingId === findingId);
  }
}

// ── Test fixtures ──────────────────────────────────────────────────────────

function validAIOutput() {
  return {
    executiveSummary: "Short summary",
    claims: [
      {
        text: "We are the fastest provider.",
        claimType: "SUPERLATIVE",
        sourceStatus: "SOURCE_REQUIRED",
        confidence: 0.6,
      },
    ],
    findings: [
      {
        category: "MISLEADING_CLAIM",
        severity: "YELLOW",
        title: "Superlative without benchmark",
        explanation: "Claim is comparative without citation.",
        escalationRequired: false,
      },
    ],
    recommendations: [
      {
        findingTitle: "Superlative without benchmark",
        action: "Add benchmark or remove superlative.",
        ownerRole: "REVIEWER",
      },
    ],
    questionsForReviewer: ["Is the audience appropriate?"],
    boundaryNotice:
      "This output is advisory and requires human review before publication or commitment.",
  };
}

class FakeProvider implements AIProvider {
  constructor(private result: unknown) {}
  async run(input: AIProviderInput): Promise<AIProviderResult> {
    return {
      output: this.result,
      provider: "mock",
      model: "mock-trust-gate-v1",
      promptVersion: "p1.0",
      tokenInput: input.inputText.length,
      tokenOutput: JSON.stringify(this.result).length,
    };
  }
}

class CaptureProvider implements AIProvider {
  input: AIProviderInput | null = null;
  constructor(private result: unknown = validAIOutput()) {}
  async run(input: AIProviderInput): Promise<AIProviderResult> {
    this.input = input;
    return {
      output: this.result,
      provider: "mock",
      model: "mock-trust-gate-v1",
      promptVersion: "p1.0",
      tokenInput: input.inputText.length,
      tokenOutput: JSON.stringify(this.result).length,
    };
  }
}

const base: SessionUser = {
  id: "u_1",
  email: "u@e.com",
  organizationId: "org_A",
  role: "CONTRIBUTOR",
};

const emptyCitationRetrieval: CitationRetrievalService = {
  async retrieveCitationsForFinding() {
    return {
      primarySourceUnits: [],
      requiredContextUnits: [],
      relatedUnits: [],
      debug: {
        seedKeysFromCategory: [],
        rankingScores: [],
        expansionPath: [],
      },
    };
  },
};

function citationRetrievalWithOneApprovedUnit(): CitationRetrievalService {
  return {
    async retrieveCitationsForFinding() {
      return {
        primarySourceUnits: [
          {
            unit: {
              id: "su_allowed",
              policySourceId: "ps_1",
              unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
              unitLabel: "Article 19",
              title: "Security safeguards",
              text: "Approved source unit text.",
              unitType: "OBLIGATION",
              legalWeight: "BINDING",
              pageStart: 1,
              pageEnd: 1,
              topicTags: ["personal_data", "safeguards"],
              isGlobalContext: false,
              approvalStatus: "APPROVED",
              createdAt: new Date(),
              updatedAt: new Date(),
            },
            policySource: {
              id: "ps_1",
              organizationId: "org_A",
              sourceKey: "KSA_PDPL",
              name: "Personal Data Protection Law",
              jurisdiction: "KSA",
              publisher: "SDAIA",
              version: "English PDF",
              effectiveDate: null,
              sourceUrl: "https://example.test/pdpl.pdf",
              profile: null,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          },
        ],
        requiredContextUnits: [],
        relatedUnits: [],
        debug: {
          seedKeysFromCategory: ["PDPL_ARTICLE_19_SECURITY_SAFEGUARDS"],
          rankingScores: [],
          expansionPath: [],
        },
      };
    },
  };
}

function build(
  provider: AIProvider = new FakeProvider(validAIOutput()),
  citationRetrieval: CitationRetrievalService = emptyCitationRetrieval,
) {
  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const recommendations = new FakeRecommendationsRepository();
  const audit = new InMemoryAuditLogger();
  const svc = makeAIReviewService({
    reviews,
    audit,
    claims,
    findings,
    recommendations,
    promptRuns,
    provider,
    citationRetrieval,
    attachCitations: async () => 0,
  });
  return { svc, reviews, claims, findings, promptRuns, recommendations, audit };
}

async function seedReview(
  reviews: FakeReviewsRepository,
  user: SessionUser,
  status: ReviewRequestRecord["status"] = "READY_FOR_REVIEW",
): Promise<ReviewRequestRecord> {
  const r = await reviews.create({
    organizationId: user.organizationId,
    createdById: user.id,
    title: "Test",
    mode: "PUBLIC_CLAIMS_REVIEW",
    inputText: "We are the fastest provider in the region.",
    status,
  });
  return r;
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("aiReviewService.runAIReviewForUser (mock provider)", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("validates and persists a valid AI output (claims, findings, recommendations)", async () => {
    const r = await seedReview(ctx.reviews, base);
    const result = await ctx.svc.runAIReviewForUser(base, r.id);
    expect(ctx.claims.records.length).toBe(1);
    expect(ctx.findings.records.length).toBe(1);
    expect(ctx.recommendations.records.length).toBe(1);
    expect(result.aiOutput.boundaryNotice).toMatch(/advisory/i);
  });

  it("rejects invalid AI output and persists nothing", async () => {
    const bad = build(new FakeProvider({ executiveSummary: 123 }));
    const r = await seedReview(bad.reviews, base);
    await expect(bad.svc.runAIReviewForUser(base, r.id)).rejects.toThrow(
      "AI_OUTPUT_INVALID",
    );
    expect(bad.claims.records).toEqual([]);
    expect(bad.findings.records).toEqual([]);
    expect(bad.recommendations.records).toEqual([]);
    expect(bad.promptRuns.records).toEqual([]);
    expect(
      bad.audit.events.find((e) => e.action === "AI_REVIEW_COMPLETED"),
    ).toBeUndefined();
  });

  it("creates PromptRun with model/promptVersion/inputHash/resultHash/token counts", async () => {
    const r = await seedReview(ctx.reviews, base);
    await ctx.svc.runAIReviewForUser(base, r.id);
    expect(ctx.promptRuns.records).toHaveLength(1);
    const pr = ctx.promptRuns.records[0];
    expect(pr.reviewRequestId).toBe(r.id);
    expect(pr.model).toBe("mock-trust-gate-v1");
    expect(pr.promptVersion).toBe("p1.0");
    expect(pr.inputHash).toMatch(/^[a-f0-9]{64}$/);
    expect(pr.resultHash).toMatch(/^[a-f0-9]{64}$/);
    expect(pr.tokenInput).toBeGreaterThan(0);
    expect(pr.tokenOutput).toBeGreaterThan(0);
  });

  it("writes an AI_REVIEW_COMPLETED audit event", async () => {
    const r = await seedReview(ctx.reviews, base);
    await ctx.svc.runAIReviewForUser(base, r.id);
    const evt = ctx.audit.events.find((e) => e.action === "AI_REVIEW_COMPLETED");
    expect(evt).toBeDefined();
    expect(evt?.entityType).toBe("ReviewRequest");
    expect(evt?.entityId).toBe(r.id);
    expect(evt?.metadata).toMatchObject({
      provider: "mock",
      model: "mock-trust-gate-v1",
      promptVersion: "p1.0",
    });
  });

  it("does not set finalDecision and keeps status READY_FOR_REVIEW", async () => {
    const r = await seedReview(ctx.reviews, base);
    const result = await ctx.svc.runAIReviewForUser(base, r.id);
    expect(result.review.status).toBe("READY_FOR_REVIEW");
    expect(result.review.finalDecision).toBeNull();
  });

  it("persists executiveSummary, questionsForReviewer, and boundaryNotice on PromptRun", async () => {
    const r = await seedReview(ctx.reviews, base);
    await ctx.svc.runAIReviewForUser(base, r.id);
    const pr = ctx.promptRuns.records[0];
    expect(pr.executiveSummary).toBe("Short summary");
    expect(pr.questionsForReviewer).toEqual([
      "Is the audience appropriate?",
    ]);
    expect(pr.boundaryNotice).toMatch(/advisory/i);
  });

  it("does not persist advisory artifacts when AI output is invalid", async () => {
    const bad = build(new FakeProvider({ executiveSummary: 123 }));
    const r = await seedReview(bad.reviews, base);
    await expect(bad.svc.runAIReviewForUser(base, r.id)).rejects.toThrow(
      "AI_OUTPUT_INVALID",
    );
    // No PromptRun at all → therefore no partial advisory artifacts.
    expect(bad.promptRuns.records).toEqual([]);
  });

  it("AI advisory view surfaces executiveSummary, questionsForReviewer, and boundaryNotice", async () => {
    const r = await seedReview(ctx.reviews, base);
    await ctx.svc.runAIReviewForUser(base, r.id);
    const advisory = await ctx.svc.getAIAdvisoryForUser(base, r.id);
    expect(advisory).not.toBeNull();
    expect(advisory!.promptRun.executiveSummary).toBe("Short summary");
    expect(advisory!.promptRun.questionsForReviewer.length).toBeGreaterThan(0);
    expect(advisory!.promptRun.boundaryNotice).toMatch(/advisory/i);
  });

  it("surfaces a separate AI advisory view from the prompt run and AI-created rows", async () => {
    const r = await seedReview(ctx.reviews, base);
    await ctx.svc.runAIReviewForUser(base, r.id);

    const advisory = await ctx.svc.getAIAdvisoryForUser(base, r.id);

    expect(advisory).not.toBeNull();
    expect(advisory!.providerLabel).toBe("Mock advisory provider");
    expect(advisory!.promptRun.model).toBe("mock-trust-gate-v1");
    expect(advisory!.claims.map((claim) => claim.text)).toContain(
      "We are the fastest provider.",
    );
    expect(advisory!.findings.map(({ finding }) => finding.title)).toContain(
      "Superlative without benchmark",
    );
  });

  it("returns no AI advisory view before a provider run", async () => {
    const r = await seedReview(ctx.reviews, base);

    await expect(ctx.svc.getAIAdvisoryForUser(base, r.id)).resolves.toBeNull();
  });

  it("passes only review text, deterministic findings, and approved source units to the provider", async () => {
    const provider = new CaptureProvider();
    const scoped = build(provider, citationRetrievalWithOneApprovedUnit());
    const r = await seedReview(scoped.reviews, base);
    await scoped.findings.createForReview({
      reviewRequestId: r.id,
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      title: "Personal data safeguards claim needs review",
      explanation: "Safeguards wording needs review.",
      evidence: "We protect customer personal data.",
      escalationRequired: false,
    });

    await scoped.svc.runAIReviewForUser(base, r.id);

    expect(provider.input).toBeTruthy();
    expect(Object.keys(provider.input!)).toEqual([
      "reviewRequestId",
      "inputText",
      "mode",
      "audience",
      "ruleFindings",
      "approvedSourceUnits",
    ]);
    expect(provider.input!.inputText).toBe(r.inputText);
    expect(provider.input!.approvedSourceUnits).toHaveLength(1);
    expect(provider.input!.approvedSourceUnits[0]).toMatchObject({
      sourceUnitId: "su_allowed",
      unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      sourceName: "Personal Data Protection Law",
    });
    expect(provider.input!.ruleFindings[0].approvedSourceUnits).toHaveLength(1);
  });

  it("strips invented AI source references before returning output", async () => {
    const resultWithReferences = validAIOutput();
    (
      resultWithReferences.findings[0] as typeof resultWithReferences.findings[number] & {
        sourceReferences: Array<{ source_unit_id: string }>;
      }
    ).sourceReferences = [
      { source_unit_id: "su_allowed" },
      { source_unit_id: "su_invented" },
    ];
    const scoped = build(
      new FakeProvider(resultWithReferences),
      citationRetrievalWithOneApprovedUnit(),
    );
    const r = await seedReview(scoped.reviews, base);
    await scoped.findings.createForReview({
      reviewRequestId: r.id,
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      title: "Personal data safeguards claim needs review",
      explanation: "Safeguards wording needs review.",
      evidence: "We protect customer personal data.",
      escalationRequired: false,
    });

    const result = await scoped.svc.runAIReviewForUser(base, r.id);

    expect(result.aiOutput.findings[0].sourceReferences).toEqual([
      { source_unit_id: "su_allowed" },
    ]);
  });

  it("rejects AI output that tries to set finalDecision", async () => {
    const bad = build(
      new FakeProvider({
        ...validAIOutput(),
        finalDecision: "APPROVED_FOR_USE",
      }),
    );
    const r = await seedReview(bad.reviews, base);

    await expect(bad.svc.runAIReviewForUser(base, r.id)).rejects.toThrow(
      "AI_OUTPUT_INVALID",
    );
    expect(
      (await bad.reviews.findByIdInOrg(r.id, base.organizationId))?.finalDecision,
    ).toBeNull();
    expect(bad.promptRuns.records).toEqual([]);
  });

  it("rejects cross-organization run with NOT_FOUND", async () => {
    const r = await seedReview(ctx.reviews, { ...base, organizationId: "org_B" });
    const intruder: SessionUser = { ...base, organizationId: "org_A" };
    await expect(ctx.svc.runAIReviewForUser(intruder, r.id)).rejects.toThrow(
      "NOT_FOUND",
    );
    expect(ctx.promptRuns.records).toEqual([]);
  });

  it("VIEWER cannot run AI review", async () => {
    const r = await seedReview(ctx.reviews, base);
    const viewer: SessionUser = { ...base, role: "VIEWER" };
    await expect(ctx.svc.runAIReviewForUser(viewer, r.id)).rejects.toThrow(
      "FORBIDDEN_ROLE",
    );
    expect(ctx.promptRuns.records).toEqual([]);
  });

  it.each(["DRAFT", "DECIDED", "ARCHIVED"] as const)(
    "%s review cannot have AI review run",
    async (status) => {
      const r = await seedReview(ctx.reviews, base, status);
      await expect(ctx.svc.runAIReviewForUser(base, r.id)).rejects.toThrow(
        "REVIEW_NOT_READY_FOR_AI",
      );
      expect(ctx.claims.records).toEqual([]);
      expect(ctx.findings.records).toEqual([]);
      expect(ctx.recommendations.records).toEqual([]);
      expect(ctx.promptRuns.records).toEqual([]);
      expect(
        ctx.audit.events.find((e) => e.action === "AI_REVIEW_COMPLETED"),
      ).toBeUndefined();
    },
  );

  it("READY_FOR_REVIEW review can run AI review", async () => {
    const r = await seedReview(ctx.reviews, base, "READY_FOR_REVIEW");
    const result = await ctx.svc.runAIReviewForUser(base, r.id);
    expect(result.review.status).toBe("READY_FOR_REVIEW");
    expect(ctx.promptRuns.records).toHaveLength(1);
  });

  it("rejects a second AI review with AI_REVIEW_ALREADY_RUN and writes nothing", async () => {
    const r = await seedReview(ctx.reviews, base, "READY_FOR_REVIEW");
    await ctx.svc.runAIReviewForUser(base, r.id);
    const claimsAfterFirst = ctx.claims.records.length;
    const findingsAfterFirst = ctx.findings.records.length;
    const recsAfterFirst = ctx.recommendations.records.length;
    const promptRunsAfterFirst = ctx.promptRuns.records.length;
    const auditAfterFirst = ctx.audit.events.filter(
      (e) => e.action === "AI_REVIEW_COMPLETED",
    ).length;

    await expect(ctx.svc.runAIReviewForUser(base, r.id)).rejects.toThrow(
      "AI_REVIEW_ALREADY_RUN",
    );

    expect(ctx.claims.records).toHaveLength(claimsAfterFirst);
    expect(ctx.findings.records).toHaveLength(findingsAfterFirst);
    expect(ctx.recommendations.records).toHaveLength(recsAfterFirst);
    expect(ctx.promptRuns.records).toHaveLength(promptRunsAfterFirst);
    expect(
      ctx.audit.events.filter((e) => e.action === "AI_REVIEW_COMPLETED"),
    ).toHaveLength(auditAfterFirst);
  });
});
