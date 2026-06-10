import { describe, it, expect, beforeEach } from "vitest";
import { makeReviewsService } from "../service";
import type { ReviewRequestRecord, ReviewsRepository } from "../repository";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";

class FakeReviewsRepository implements ReviewsRepository {
  records: ReviewRequestRecord[] = [];
  private counter = 0;
  async create(input: Omit<ReviewRequestRecord, "id" | "createdAt" | "updatedAt" | "finalDecision" | "riskLevel" | "audience" | "riskTolerance"> & { audience?: string | null; riskTolerance?: string | null }) {
    this.counter += 1;
    const record: ReviewRequestRecord = {
      id: `rev_${this.counter}`,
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
    this.records.push(record);
    return record;
  }
  async listByOrg({ organizationId, limit = 50 }: { organizationId: string; limit?: number }) {
    return this.records
      .filter((r) => r.organizationId === organizationId)
      .slice(0, limit)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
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

// CRUD tests don't exercise analysis; stub the deps required by makeReviewsService.
const stubClaims = {
  async createForReview() { throw new Error("unused"); },
  async listByReview() { return []; },
};
const stubFindings = {
  async createForReview() { throw new Error("unused"); },
  async listByReview() { return []; },
};
const stubAnalyzer = { analyze() { return []; } };
const stubAttachCitations = async () => 0;

const validInput = {
  title: "Q1 marketing email",
  mode: "PUBLIC_CLAIMS_REVIEW" as const,
  inputText: "We are the #1 provider in the region.",
};

const baseUser: SessionUser = {
  id: "u_1",
  email: "user@example.com",
  organizationId: "org_A",
  role: "CONTRIBUTOR",
};

function build() {
  const reviews = new FakeReviewsRepository();
  const audit = new InMemoryAuditLogger();
  const svc = makeReviewsService({
    reviews,
    audit,
    claims: stubClaims,
    findings: stubFindings,
    analyzer: stubAnalyzer,
    attachCitations: stubAttachCitations,
  });
  return { svc, reviews, audit };
}

describe("reviewsService.createReviewRequest", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("creates a ReviewRequest with valid input", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, validInput);
    expect(r.id).toBeTruthy();
    expect(r.title).toBe(validInput.title);
    expect(r.organizationId).toBe(baseUser.organizationId);
    expect(r.createdById).toBe(baseUser.id);
    expect(ctx.reviews.records).toHaveLength(1);
  });

  it("starts the new ReviewRequest with status DRAFT", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, validInput);
    expect(r.status).toBe("DRAFT");
    expect(r.finalDecision).toBeNull();
  });

  it("rejects an unknown mode (Zod)", async () => {
    await expect(
      ctx.svc.createReviewRequest(baseUser, { ...validInput, mode: "MATTER_REVIEW" as unknown as typeof validInput.mode }),
    ).rejects.toThrow();
  });

  it("rejects an empty title (Zod)", async () => {
    await expect(
      ctx.svc.createReviewRequest(baseUser, { ...validInput, title: "" }),
    ).rejects.toThrow();
  });

  it("rejects empty inputText (Zod)", async () => {
    await expect(
      ctx.svc.createReviewRequest(baseUser, { ...validInput, inputText: "" }),
    ).rejects.toThrow();
  });

  it.each(["CONTRIBUTOR", "REVIEWER", "ADMIN"] as const)(
    "%s can create review requests",
    async (role) => {
      const user: SessionUser = { ...baseUser, role };
      const r = await ctx.svc.createReviewRequest(user, validInput);
      expect(r.id).toBeTruthy();
    },
  );

  it("VIEWER cannot create review requests", async () => {
    const viewer: SessionUser = { ...baseUser, role: "VIEWER" };
    await expect(ctx.svc.createReviewRequest(viewer, validInput)).rejects.toThrow(
      "FORBIDDEN_ROLE",
    );
    expect(ctx.reviews.records).toHaveLength(0);
    expect(ctx.audit.events).toHaveLength(0);
  });

  it("writes an AuditEvent with action REVIEW_REQUEST_CREATED", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, validInput);
    expect(ctx.audit.events).toHaveLength(1);
    expect(ctx.audit.events[0]).toMatchObject({
      organizationId: baseUser.organizationId,
      actorId: baseUser.id,
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: r.id,
    });
  });

  it("does not create a PromptRun when a review is created", async () => {
    // Structural: the service has no PromptRun dependency. A repo-level guard is impossible
    // without coupling, so we assert no PromptRun-shaped artifact appears in the test audit
    // (which is the only side-channel a leak could surface through here).
    await ctx.svc.createReviewRequest(baseUser, validInput);
    const promptEvents = ctx.audit.events.filter((e) => e.action === "PROMPT_RUN_RECORDED");
    expect(promptEvents).toEqual([]);
  });
});

describe("reviewsService organization isolation", () => {
  it("lists only review requests from the caller's organization", async () => {
    const { svc, reviews } = build();
    await svc.createReviewRequest({ ...baseUser, organizationId: "org_A" }, validInput);
    await svc.createReviewRequest(
      { ...baseUser, id: "u_2", organizationId: "org_B" },
      { ...validInput, title: "Other org review" },
    );
    expect(reviews.records).toHaveLength(2);
    const listA = await svc.listForUser({ ...baseUser, organizationId: "org_A" });
    expect(listA).toHaveLength(1);
    expect(listA[0].organizationId).toBe("org_A");
  });

  it("cannot fetch a ReviewRequest belonging to another organization", async () => {
    const { svc } = build();
    const r = await svc.createReviewRequest(
      { ...baseUser, organizationId: "org_B" },
      validInput,
    );
    const intruder: SessionUser = { ...baseUser, organizationId: "org_A" };
    const got = await svc.getForUser(intruder, r.id);
    expect(got).toBeNull();
  });
});
