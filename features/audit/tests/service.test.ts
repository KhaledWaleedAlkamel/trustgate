// Read-side tests for the audit feature. Reads are org-scoped, role-gated,
// hard-limited to 50, and ordered newest-first. The viewer is read-only —
// it cannot create / update / delete an AuditEvent or any other entity.

import { describe, it, expect, beforeEach } from "vitest";
import { makeAuditService } from "../service";
import type { AuditRepository } from "../repository";
import type { AuditEventRecord } from "../types";
import type { AuditEventInput } from "@/lib/audit/log";
import type { SessionUser, UserRole } from "@/lib/auth/session";

class FakeAuditRepository implements AuditRepository {
  events: AuditEventRecord[] = [];
  emailsByOrg: Map<string, Map<string, string>> = new Map();
  private n = 0;
  async create(event: AuditEventInput) {
    this.n += 1;
    this.events.push({
      id: `ev_${this.n}`,
      organizationId: event.organizationId,
      actorId: event.actorId,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      metadata: (event.metadata as Record<string, unknown> | undefined) ?? null,
      createdAt: new Date(Date.now() + this.n),
    });
  }
  async listByOrg(organizationId: string, limit = 50) {
    return this.events
      .filter((e) => e.organizationId === organizationId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
  async findActorEmailsInOrg(organizationId: string, actorIds: string[]) {
    const orgEmails = this.emailsByOrg.get(organizationId) ?? new Map();
    const out: Record<string, string> = {};
    for (const id of actorIds) {
      const email = orgEmails.get(id);
      if (email) out[id] = email;
    }
    return out;
  }
  seedActorEmail(organizationId: string, actorId: string, email: string) {
    const m = this.emailsByOrg.get(organizationId) ?? new Map<string, string>();
    m.set(actorId, email);
    this.emailsByOrg.set(organizationId, m);
  }
}

function userWith(role: UserRole, organizationId = "org_A"): SessionUser {
  return { id: `u_${role}`, email: `${role}@x`, organizationId, role };
}

function build() {
  const repo = new FakeAuditRepository();
  const svc = makeAuditService({ repo });
  return { svc, repo };
}

async function seed(
  repo: FakeAuditRepository,
  count: number,
  organizationId: string,
  action: AuditEventInput["action"] = "REVIEW_REQUEST_CREATED",
) {
  for (let i = 0; i < count; i += 1) {
    await repo.create({
      organizationId,
      actorId: "u_actor",
      action,
      entityType: "ReviewRequest",
      entityId: `rev_${organizationId}_${i}`,
      metadata: { i },
    });
  }
}

describe("auditService.listRecentForUser — org scoping", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("returns only events for the caller's organization", async () => {
    await seed(ctx.repo, 3, "org_A");
    await seed(ctx.repo, 2, "org_B");
    const result = await ctx.svc.listRecentForUser(userWith("ADMIN", "org_A"));
    expect(result).toHaveLength(3);
    for (const e of result) expect(e.organizationId).toBe("org_A");
  });

  it("excludes cross-organization events (returns empty for a foreign org)", async () => {
    await seed(ctx.repo, 5, "org_B");
    const result = await ctx.svc.listRecentForUser(userWith("ADMIN", "org_A"));
    expect(result).toEqual([]);
  });
});

describe("auditService.listRecentForUser — ordering and limit", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("orders events newest-first", async () => {
    await seed(ctx.repo, 5, "org_A");
    const result = await ctx.svc.listRecentForUser(userWith("ADMIN"));
    for (let i = 1; i < result.length; i += 1) {
      expect(result[i - 1].createdAt.getTime()).toBeGreaterThanOrEqual(
        result[i].createdAt.getTime(),
      );
    }
  });

  it("hard-limits the result to at most 50 events", async () => {
    await seed(ctx.repo, 75, "org_A");
    const result = await ctx.svc.listRecentForUser(userWith("ADMIN"));
    expect(result.length).toBe(50);
  });

  it("caps a caller-supplied limit at 50 (no SQL-blast escape hatch)", async () => {
    await seed(ctx.repo, 200, "org_A");
    const result = await ctx.svc.listRecentForUser(userWith("ADMIN"), 9999);
    expect(result.length).toBe(50);
  });
});

describe("auditService.listRecentForUser — role policy", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it.each(["VIEWER", "CONTRIBUTOR", "REVIEWER", "ADMIN"] as const)(
    "%s can read the audit log",
    async (role) => {
      await seed(ctx.repo, 1, "org_A");
      const result = await ctx.svc.listRecentForUser(userWith(role));
      expect(result).toHaveLength(1);
    },
  );
});

describe("auditService.listRecentForUser — read-only", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("does not create, update, or delete any AuditEvent", async () => {
    await seed(ctx.repo, 3, "org_A");
    const before = ctx.repo.events.map((e) => ({ ...e }));
    await ctx.svc.listRecentForUser(userWith("ADMIN"));
    expect(ctx.repo.events).toEqual(before);
  });
});

describe("auditService.listRecentForUser — empty state", () => {
  it("returns an empty array when nothing has been recorded yet", async () => {
    const { svc } = build();
    const result = await svc.listRecentForUser(userWith("ADMIN"));
    expect(result).toEqual([]);
  });
});

describe("auditService.listRecentEnrichedForUser", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("attaches the actor email when a matching same-org User exists", async () => {
    await ctx.repo.create({
      organizationId: "org_A",
      actorId: "u_actor",
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    ctx.repo.seedActorEmail("org_A", "u_actor", "demo@example.test");
    const result = await ctx.svc.listRecentEnrichedForUser(userWith("ADMIN"));
    expect(result).toHaveLength(1);
    expect(result[0].actorEmail).toBe("demo@example.test");
  });

  it("leaves actorEmail null when the actor id cannot be resolved in this org", async () => {
    await ctx.repo.create({
      organizationId: "org_A",
      actorId: "u_unknown",
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    const result = await ctx.svc.listRecentEnrichedForUser(userWith("ADMIN"));
    expect(result[0].actorEmail).toBeNull();
  });

  it("does not cross orgs when looking up actor emails", async () => {
    await ctx.repo.create({
      organizationId: "org_A",
      actorId: "u_actor",
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    // The same actor id exists under another org with an email — must NOT
    // be returned for org_A's caller.
    ctx.repo.seedActorEmail("org_B", "u_actor", "leak@example.test");
    const result = await ctx.svc.listRecentEnrichedForUser(userWith("ADMIN"));
    expect(result[0].actorEmail).toBeNull();
  });

  it("leaves actorEmail null when actorId is null on the event", async () => {
    await ctx.repo.create({
      organizationId: "org_A",
      actorId: null,
      action: "REVIEW_REQUEST_CREATED",
      entityType: "ReviewRequest",
      entityId: "rev_1",
    });
    const result = await ctx.svc.listRecentEnrichedForUser(userWith("ADMIN"));
    expect(result[0].actorEmail).toBeNull();
  });
});
