import { describe, it, expect, beforeEach } from "vitest";
import { makeApprovalsService } from "../service";
import type { ApprovalsRepository } from "../repository";
import type { ApprovalRecordRecord } from "../types";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import { NotFoundError } from "@/lib/security/orgAccess";
import {
  FakeReviewsRepository,
  FakeFindingsRepository,
  FakeCitationsRepository,
  FakePromptRunsRepository,
} from "@/tests/helpers/fakes";
import type { SessionUser, UserRole } from "@/lib/auth/session";

class FakeApprovalsRepository implements ApprovalsRepository {
  records: ApprovalRecordRecord[] = [];
  private counter = 0;
  async create(input: Parameters<ApprovalsRepository["create"]>[0]) {
    this.counter += 1;
    const r: ApprovalRecordRecord = {
      id: `appr_${this.counter}`,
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
  return {
    id: `u_${role}`,
    email: `${role.toLowerCase()}@example.com`,
    organizationId,
    role,
  };
}

function build() {
  const reviews = new FakeReviewsRepository();
  const approvals = new FakeApprovalsRepository();
  const audit = new InMemoryAuditLogger();
  const findings = new FakeFindingsRepository();
  const citations = new FakeCitationsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const svc = makeApprovalsService({ reviews, approvals, audit, findings, citations });
  return { svc, reviews, approvals, audit, findings, citations, promptRuns };
}

async function seedReview(
  reviews: FakeReviewsRepository,
  status: "DRAFT" | "READY_FOR_REVIEW" | "DECIDED" | "ARCHIVED",
  organizationId = ORG,
) {
  const r = await reviews.create({
    organizationId,
    createdById: "u_creator",
    title: "Q1 marketing email",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    riskTolerance: null,
    inputText: "We are the #1 provider.",
    status: "DRAFT",
  });
  if (status !== "DRAFT") {
    await reviews.updateAnalysisOutcome(r.id, {
      status: status === "READY_FOR_REVIEW" ? "READY_FOR_REVIEW" : status,
      riskLevel: "YELLOW",
    });
  }
  return r;
}

describe("approvalsService.recordDecision — role gate", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("REVIEWER can record decision", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    const out = await ctx.svc.recordDecision(userWith("REVIEWER"), {
      reviewRequestId: r.id,
      finalDecision: "APPROVED_FOR_USE",
    });
    expect(out.id).toBeTruthy();
    expect(out.decision).toBe("APPROVED_FOR_USE");
  });

  it("ADMIN can record decision", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    const out = await ctx.svc.recordDecision(userWith("ADMIN"), {
      reviewRequestId: r.id,
      finalDecision: "NEEDS_REVISION",
    });
    expect(out.decision).toBe("NEEDS_REVISION");
  });

  it("CONTRIBUTOR cannot record decision", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await expect(
      ctx.svc.recordDecision(userWith("CONTRIBUTOR"), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow("FORBIDDEN_ROLE");
    expect(ctx.approvals.records).toHaveLength(0);
    expect(ctx.audit.events).toHaveLength(0);
  });

  it("VIEWER cannot record decision", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await expect(
      ctx.svc.recordDecision(userWith("VIEWER"), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow("FORBIDDEN_ROLE");
    expect(ctx.approvals.records).toHaveLength(0);
  });
});

describe("approvalsService.recordDecision — side effects", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("creates an ApprovalRecord", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await ctx.svc.recordDecision(userWith("REVIEWER"), {
      reviewRequestId: r.id,
      finalDecision: "APPROVED_FOR_USE",
      reviewerNote: "Looks fine after edits",
    });
    expect(ctx.approvals.records).toHaveLength(1);
    expect(ctx.approvals.records[0]).toMatchObject({
      reviewRequestId: r.id,
      reviewerId: "u_REVIEWER",
      decision: "APPROVED_FOR_USE",
      comment: "Looks fine after edits",
    });
  });

  it("updates ReviewRequest.finalDecision", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await ctx.svc.recordDecision(userWith("REVIEWER"), {
      reviewRequestId: r.id,
      finalDecision: "ESCALATE_TO_LEGAL",
    });
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.finalDecision).toBe("ESCALATE_TO_LEGAL");
  });

  it("sets ReviewRequest.status to DECIDED", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await ctx.svc.recordDecision(userWith("ADMIN"), {
      reviewRequestId: r.id,
      finalDecision: "REJECTED",
    });
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.status).toBe("DECIDED");
  });

  it("writes a REVIEW_DECISION_RECORDED audit event", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await ctx.svc.recordDecision(userWith("REVIEWER"), {
      reviewRequestId: r.id,
      finalDecision: "APPROVED_FOR_USE",
    });
    expect(ctx.audit.events).toHaveLength(1);
    expect(ctx.audit.events[0]).toMatchObject({
      organizationId: ORG,
      actorId: "u_REVIEWER",
      action: "REVIEW_DECISION_RECORDED",
      entityType: "ReviewRequest",
      entityId: r.id,
    });
  });

  it("does not create a PromptRun", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await ctx.svc.recordDecision(userWith("REVIEWER"), {
      reviewRequestId: r.id,
      finalDecision: "APPROVED_FOR_USE",
    });
    expect(ctx.promptRuns.records).toHaveLength(0);
  });
});

describe("approvalsService.recordDecision — status guards", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("refuses to record a decision for a DRAFT review", async () => {
    const r = await seedReview(ctx.reviews, "DRAFT");
    await expect(
      ctx.svc.recordDecision(userWith("REVIEWER"), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow("INVALID_REVIEW_STATUS");
    expect(ctx.approvals.records).toHaveLength(0);
    expect(ctx.audit.events).toHaveLength(0);
  });

  it("refuses to record a decision for an already DECIDED review", async () => {
    const r = await seedReview(ctx.reviews, "DECIDED");
    await expect(
      ctx.svc.recordDecision(userWith("REVIEWER"), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow("INVALID_REVIEW_STATUS");
    expect(ctx.approvals.records).toHaveLength(0);
  });

  it("refuses to record a decision for an ARCHIVED review", async () => {
    const r = await seedReview(ctx.reviews, "ARCHIVED");
    await expect(
      ctx.svc.recordDecision(userWith("REVIEWER"), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow("INVALID_REVIEW_STATUS");
  });
});

describe("approvalsService.recordDecision — org isolation", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("cross-org decision returns NOT_FOUND-style behavior (no existence leak)", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW", OTHER_ORG);
    await expect(
      ctx.svc.recordDecision(userWith("REVIEWER", ORG), {
        reviewRequestId: r.id,
        finalDecision: "APPROVED_FOR_USE",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(ctx.approvals.records).toHaveLength(0);
    expect(ctx.audit.events).toHaveLength(0);
    // Foreign review must be untouched.
    const stored = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(stored.finalDecision).toBeNull();
    expect(stored.status).toBe("READY_FOR_REVIEW");
  });
});

describe("approvalsService.recordDecision — input validation", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("rejects an unknown finalDecision value via Zod", async () => {
    const r = await seedReview(ctx.reviews, "READY_FOR_REVIEW");
    await expect(
      ctx.svc.recordDecision(userWith("REVIEWER"), {
        reviewRequestId: r.id,
        finalDecision: "SAFE" as unknown as "APPROVED_FOR_USE",
      }),
    ).rejects.toThrow();
    expect(ctx.approvals.records).toHaveLength(0);
  });
});
