// Dashboard metrics — read-only, org-scoped counts surfaced on the dashboard.
// Replaces the placeholder "—" values. No new schema, no analytics module.

import { describe, it, expect, beforeEach } from "vitest";
import { makeReviewsService } from "../service";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser, UserRole } from "@/lib/auth/session";
import { FakeReviewsRepository } from "@/tests/helpers/fakes";

// Stubs for deps that are not exercised by metric queries.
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

function userWith(role: UserRole, organizationId = "org_A"): SessionUser {
  return { id: `u_${role}`, email: `${role}@x`, organizationId, role };
}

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

async function seed(
  reviews: FakeReviewsRepository,
  opts: {
    organizationId: string;
    status?: "DRAFT" | "READY_FOR_REVIEW" | "DECIDED" | "ARCHIVED";
    riskLevel?: "GREEN" | "YELLOW" | "RED" | "BLACK" | null;
  },
) {
  const r = await reviews.create({
    organizationId: opts.organizationId,
    createdById: "u_creator",
    title: "t",
    mode: "PUBLIC_CLAIMS_REVIEW",
    audience: null,
    riskTolerance: null,
    inputText: "x",
    status: "DRAFT",
  });
  if (opts.status && opts.status !== "DRAFT") {
    await reviews.updateAnalysisOutcome(r.id, {
      status: opts.status,
      riskLevel: opts.riskLevel ?? "YELLOW",
    });
  } else if (opts.riskLevel) {
    // Status stays DRAFT but riskLevel is set for the high-risk filter test.
    const stored = reviews.records.find((x) => x.id === r.id)!;
    stored.riskLevel = opts.riskLevel;
  }
  return r;
}

describe("reviewsService.getDashboardMetricsForUser — org scoping", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("counts only reviews in the caller's organization", async () => {
    await seed(ctx.reviews, { organizationId: "org_A", status: "DRAFT" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "READY_FOR_REVIEW" });
    await seed(ctx.reviews, { organizationId: "org_B", status: "DRAFT" });
    await seed(ctx.reviews, { organizationId: "org_B", status: "DECIDED" });
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("ADMIN"));
    expect(m.total).toBe(2);
  });

  it("excludes cross-organization reviews from every counter", async () => {
    await seed(ctx.reviews, { organizationId: "org_B", status: "READY_FOR_REVIEW" });
    await seed(ctx.reviews, { organizationId: "org_B", status: "DECIDED" });
    await seed(ctx.reviews, {
      organizationId: "org_B",
      status: "DRAFT",
      riskLevel: "RED",
    });
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("ADMIN", "org_A"));
    expect(m).toEqual({ total: 0, readyForReview: 0, decided: 0, highRisk: 0 });
  });
});

describe("reviewsService.getDashboardMetricsForUser — counters", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("reports total reviews correctly", async () => {
    for (let i = 0; i < 5; i += 1) {
      await seed(ctx.reviews, { organizationId: "org_A", status: "DRAFT" });
    }
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("VIEWER"));
    expect(m.total).toBe(5);
  });

  it("reports READY_FOR_REVIEW count correctly", async () => {
    await seed(ctx.reviews, { organizationId: "org_A", status: "READY_FOR_REVIEW" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "READY_FOR_REVIEW" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "DRAFT" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "DECIDED" });
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("REVIEWER"));
    expect(m.readyForReview).toBe(2);
  });

  it("reports DECIDED count correctly", async () => {
    await seed(ctx.reviews, { organizationId: "org_A", status: "DECIDED" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "DECIDED" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "DECIDED" });
    await seed(ctx.reviews, { organizationId: "org_A", status: "READY_FOR_REVIEW" });
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("ADMIN"));
    expect(m.decided).toBe(3);
  });

  it("reports high-risk count (RED or BLACK) correctly and excludes GREEN/YELLOW", async () => {
    await seed(ctx.reviews, { organizationId: "org_A", riskLevel: "RED" });
    await seed(ctx.reviews, { organizationId: "org_A", riskLevel: "BLACK" });
    await seed(ctx.reviews, { organizationId: "org_A", riskLevel: "YELLOW" });
    await seed(ctx.reviews, { organizationId: "org_A", riskLevel: "GREEN" });
    await seed(ctx.reviews, { organizationId: "org_A", riskLevel: null });
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("CONTRIBUTOR"));
    expect(m.highRisk).toBe(2);
  });

  it("returns zeros (not nulls) when the organization has no reviews", async () => {
    const m = await ctx.svc.getDashboardMetricsForUser(userWith("ADMIN"));
    expect(m).toEqual({ total: 0, readyForReview: 0, decided: 0, highRisk: 0 });
  });
});

describe("reviewsService.getDashboardMetricsForUser — read-only", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("does not mutate review status, finalDecision, riskLevel, or audit history", async () => {
    const r = await seed(ctx.reviews, {
      organizationId: "org_A",
      status: "READY_FOR_REVIEW",
      riskLevel: "RED",
    });
    const before = JSON.parse(
      JSON.stringify(ctx.reviews.records.find((x) => x.id === r.id)!),
    );
    const auditBefore = ctx.audit.events.length;

    await ctx.svc.getDashboardMetricsForUser(userWith("ADMIN"));

    const after = ctx.reviews.records.find((x) => x.id === r.id)!;
    expect(after.status).toBe(before.status);
    expect(after.finalDecision).toBe(before.finalDecision);
    expect(after.riskLevel).toBe(before.riskLevel);
    expect(ctx.audit.events.length).toBe(auditBefore);
  });
});

describe("reviewsService.listRecentForUser — org scoping and ordering", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("returns only reviews from the caller's organization", async () => {
    await seed(ctx.reviews, { organizationId: "org_A" });
    await seed(ctx.reviews, { organizationId: "org_A" });
    await seed(ctx.reviews, { organizationId: "org_B" });

    const rows = await ctx.svc.listRecentForUser(userWith("ADMIN", "org_A"), 5);
    expect(rows.length).toBe(2);
    for (const r of rows) expect(r.organizationId).toBe("org_A");
  });

  it("returns the empty list when the organization has no reviews", async () => {
    const rows = await ctx.svc.listRecentForUser(userWith("VIEWER", "org_A"), 5);
    expect(rows).toEqual([]);
  });

  it("rejects roles below VIEWER", async () => {
    await expect(
      ctx.svc.listRecentForUser(
        // @ts-expect-error — exercising the role guard with an unknown role.
        { ...userWith("ADMIN", "org_A"), role: "STRANGER" },
        5,
      ),
    ).rejects.toThrow(/FORBIDDEN_ROLE/);
  });
});

describe("dashboard page — layering", () => {
  it("app/(dashboard)/page.tsx does not import Prisma directly", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const file = path.resolve(
      __dirname,
      "..",
      "..",
      "..",
      "app",
      "(dashboard)",
      "dashboard",
      "page.tsx",
    );
    const text = fs.readFileSync(file, "utf8");
    expect(text).not.toMatch(/from\s+["']@prisma\/client["']/);
    expect(text).not.toMatch(/from\s+["']@\/lib\/db\/prisma["']/);
  });

  it("app/(dashboard)/page.tsx no longer renders '—' placeholders for the four metric values", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const file = path.resolve(
      __dirname,
      "..",
      "..",
      "..",
      "app",
      "(dashboard)",
      "dashboard",
      "page.tsx",
    );
    const text = fs.readFileSync(file, "utf8");
    // Old code had four `value="—"` literals. The new code must use the live
    // metrics object, so the literal placeholder string must be gone.
    expect(text).not.toMatch(/value=["']—["']/);
  });
});
