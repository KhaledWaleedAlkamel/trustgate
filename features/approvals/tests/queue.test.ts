import { describe, it, expect, beforeEach } from "vitest";
import { makeApprovalsService } from "../service";
import type { ApprovalsRepository } from "../repository";
import type { ApprovalRecordRecord } from "../types";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import {
  FakeReviewsRepository,
  FakeFindingsRepository,
  FakeCitationsRepository,
} from "@/tests/helpers/fakes";
import type { SessionUser, UserRole } from "@/lib/auth/session";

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
  const approvals = new FakeApprovalsRepository();
  const audit = new InMemoryAuditLogger();
  const findings = new FakeFindingsRepository();
  const citations = new FakeCitationsRepository();
  const svc = makeApprovalsService({ reviews, approvals, audit, findings, citations });
  return { svc, reviews, approvals, audit, findings, citations };
}

async function seedReview(
  reviews: FakeReviewsRepository,
  opts: {
    status: "DRAFT" | "READY_FOR_REVIEW" | "DECIDED" | "ARCHIVED";
    organizationId?: string;
    title?: string;
  },
) {
  const r = await reviews.create({
    organizationId: opts.organizationId ?? ORG,
    createdById: "u_creator",
    title: opts.title ?? "Untitled",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    riskTolerance: null,
    inputText: "body",
    status: "DRAFT",
  });
  if (opts.status !== "DRAFT") {
    await reviews.updateAnalysisOutcome(r.id, {
      status: opts.status,
      riskLevel: "RED",
    });
  }
  return r;
}

describe("approvalsService.listApprovalQueueForUser — filters", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("lists only READY_FOR_REVIEW reviews for the current organization", async () => {
    await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW", title: "ready_A" });
    await seedReview(ctx.reviews, { status: "DRAFT", title: "draft_A" });
    await seedReview(ctx.reviews, { status: "DECIDED", title: "decided_A" });
    await seedReview(ctx.reviews, { status: "ARCHIVED", title: "archived_A" });
    await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      title: "ready_B",
      organizationId: OTHER_ORG,
    });

    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    const titles = queue.map((q) => q.title).sort();
    expect(titles).toEqual(["ready_A"]);
  });

  it("excludes DRAFT reviews", async () => {
    await seedReview(ctx.reviews, { status: "DRAFT", title: "draft" });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue).toEqual([]);
  });

  it("excludes DECIDED reviews", async () => {
    await seedReview(ctx.reviews, { status: "DECIDED", title: "decided" });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue).toEqual([]);
  });

  it("excludes ARCHIVED reviews", async () => {
    await seedReview(ctx.reviews, { status: "ARCHIVED", title: "archived" });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue).toEqual([]);
  });

  it("excludes other-organization READY_FOR_REVIEW reviews", async () => {
    await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      title: "other_org",
      organizationId: OTHER_ORG,
    });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue).toEqual([]);
  });
});

describe("approvalsService.listApprovalQueueForUser — row shape", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("each row exposes title, mode, riskLevel, createdAt, and a citation-coverage flag", async () => {
    const r = await seedReview(ctx.reviews, {
      status: "READY_FOR_REVIEW",
      title: "Q1 marketing email",
    });
    const finding = await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "MISLEADING_CLAIM",
      severity: "RED",
      title: "f",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    await ctx.citations.createForFinding({
      findingId: finding.id,
      sourceUnitId: "u_1",
      quote: null,
      relevanceNote: null,
    });

    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({
      id: r.id,
      title: "Q1 marketing email",
      mode: "PUBLIC_CLAIMS_REVIEW",
      riskLevel: "RED",
      hasCitations: true,
    });
    expect(queue[0].createdAt).toBeInstanceOf(Date);
  });

  it("hasCitations is false when findings exist without citations", async () => {
    const r = await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW", title: "x" });
    await ctx.findings.createForReview({
      reviewRequestId: r.id,
      claimId: null,
      category: "MISLEADING_CLAIM",
      severity: "YELLOW",
      title: "f",
      explanation: "x",
      evidence: null,
      escalationRequired: false,
    });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue[0].hasCitations).toBe(false);
  });

  it("hasCitations is false when no findings exist", async () => {
    await seedReview(ctx.reviews, { status: "READY_FOR_REVIEW", title: "x" });
    const queue = await ctx.svc.listApprovalQueueForUser(userWith("REVIEWER"));
    expect(queue[0].hasCitations).toBe(false);
  });
});
