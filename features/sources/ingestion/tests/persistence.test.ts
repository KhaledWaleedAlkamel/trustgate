import { describe, it, expect, beforeEach } from "vitest";
import type { SessionUser, UserRole } from "@/lib/auth/session";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import {
  makeIngestionService,
  type IngestionRepository,
  type PersistedUnit,
  type CreatePolicySourceArgs,
  type CreateUnitArgs,
  type CreateDependencyArgs,
} from "../persistence";
import { IngestionDocumentDraftSchema } from "../contract";
import { PDPL_DRAFT } from "../fixtures/pdpl";

// ---- in-memory fake repository --------------------------------------------

let seq = 0;
class FakeIngestionRepository implements IngestionRepository {
  policySources: Array<{ id: string; organizationId: string; sourceKey: string }> = [];
  units: PersistedUnit[] = [];
  deps: CreateDependencyArgs[] = [];

  async findPolicySourceByKeyInOrg(orgId: string, sourceKey: string) {
    return (
      this.policySources.find(
        (p) => p.organizationId === orgId && p.sourceKey === sourceKey,
      ) ?? null
    );
  }
  async createPolicySource(args: CreatePolicySourceArgs) {
    const rec = { id: `ps_${++seq}`, organizationId: args.organizationId, sourceKey: args.sourceKey };
    this.policySources.push(rec);
    return { id: rec.id };
  }
  async createUnit(args: CreateUnitArgs): Promise<PersistedUnit> {
    const u: PersistedUnit = {
      id: `u_${++seq}`,
      organizationId: args.organizationId,
      policySourceId: args.policySourceId,
      sourceKey: args.sourceKey,
      unitKey: args.unitKey,
      approvalStatus: "DRAFT",
      lifecycleStatus: args.lifecycleStatus,
    };
    this.units.push(u);
    return u;
  }
  async createDependency(args: CreateDependencyArgs) {
    this.deps.push(args);
  }
  async listUnitsBySourceInOrg(orgId: string, sourceKey: string) {
    return this.units.filter(
      (u) => u.organizationId === orgId && u.sourceKey === sourceKey,
    );
  }
  async setUnitApproval(unitId: string, status: PersistedUnit["approvalStatus"]) {
    const u = this.units.find((x) => x.id === unitId);
    if (u) u.approvalStatus = status;
  }
}

// ---- helpers ---------------------------------------------------------------

function user(role: UserRole, organizationId = "org-a"): SessionUser {
  return { id: `user-${role}-${organizationId}`, email: "x@local", organizationId, role };
}

function smallDraft(sourceKey = "sa-pdpl") {
  return IngestionDocumentDraftSchema.parse({
    sourceKey,
    name: "Test Law",
    fileHash: "a".repeat(64),
    profile: {
      sourceType: "LAW",
      structureType: "ARTICLE_BASED",
      defaultUnitType: "ARTICLE",
      hasChapters: false,
      hasDefinitions: true,
      hasExamples: false,
      dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
      citationStyle: "ARTICLE_AND_TITLE",
    },
    units: [
      {
        sourceKey, unitKey: "T_ART_1", unitLabel: "Article 1", title: "Definitions",
        text: "defs", unitType: "DEFINITIONS", legalWeight: "CONTEXT_ONLY",
        topicTags: ["definitions"], isGlobalContext: true, dependencies: [],
      },
      {
        sourceKey, unitKey: "T_ART_2", unitLabel: "Article 2", title: "Consent",
        text: "consent rule", unitType: "ARTICLE", legalWeight: "BINDING",
        topicTags: ["consent"],
        dependencies: [{ toUnitKey: "T_ART_1", relation: "DEPENDS_ON", origin: "SEMANTIC" }],
      },
    ],
  });
}

let repo: FakeIngestionRepository;
let audit: InMemoryAuditLogger;
let service: ReturnType<typeof makeIngestionService>;

beforeEach(() => {
  repo = new FakeIngestionRepository();
  audit = new InMemoryAuditLogger();
  service = makeIngestionService({ repo, audit });
});

describe("persistDraft", () => {
  it("creates every unit as DRAFT — nothing is retrievable until approved", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    expect(repo.units).toHaveLength(2);
    expect(repo.units.every((u) => u.approvalStatus === "DRAFT")).toBe(true);
  });

  it("scopes all units to the actor's organization", async () => {
    await service.persistDraft(user("REVIEWER", "org-b"), smallDraft());
    expect(repo.units.every((u) => u.organizationId === "org-b")).toBe(true);
  });

  it("persists dependency edges with their origin (explicit vs semantic)", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    expect(repo.deps).toHaveLength(1);
    expect(repo.deps[0].origin).toBe("SEMANTIC");
    expect(repo.deps[0].relationType).toBe("DEPENDS_ON");
  });

  it("logs a SOURCE_DOCUMENT_INGESTED audit event", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    const e = audit.events.find((x) => x.action === "SOURCE_DOCUMENT_INGESTED");
    expect(e).toBeTruthy();
    expect(e?.organizationId).toBe("org-a");
    expect(e?.actorId).toBe("user-REVIEWER-org-a");
  });

  it("refuses a VIEWER (authorization)", async () => {
    await expect(service.persistDraft(user("VIEWER"), smallDraft())).rejects.toThrow(
      /FORBIDDEN_ROLE/,
    );
    expect(repo.units).toHaveLength(0);
  });

  it("rejects an internally-inconsistent draft (unresolved edge)", async () => {
    const bad = smallDraft();
    bad.units[1].dependencies = [
      { toUnitKey: "T_ART_999", relation: "DEPENDS_ON", origin: "EXPLICIT_REFERENCE", crossDoc: false },
    ];
    await expect(service.persistDraft(user("REVIEWER"), bad)).rejects.toThrow(/INVALID_DRAFT/);
  });

  it("is idempotent — re-ingesting the same sourceKey does not duplicate units", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    const result = await service.persistDraft(user("REVIEWER"), smallDraft());
    expect(result.skipped).toBe(true);
    expect(repo.units).toHaveLength(2);
  });

  it("handles the full 43-article PDPL draft", async () => {
    const parsed = IngestionDocumentDraftSchema.parse(PDPL_DRAFT);
    const result = await service.persistDraft(user("ADMIN"), parsed);
    expect(result.created).toBe(43);
    expect(repo.units).toHaveLength(43);
    expect(repo.units.every((u) => u.approvalStatus === "DRAFT")).toBe(true);
  });
});

describe("approveUnits", () => {
  it("requires REVIEWER or ADMIN — a CONTRIBUTOR is refused", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    await expect(
      service.approveUnits(user("CONTRIBUTOR"), "sa-pdpl", ["T_ART_1"]),
    ).rejects.toThrow(/FORBIDDEN_ROLE/);
  });

  it("transitions DRAFT -> APPROVED and logs an audit event per unit", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    const n = await service.approveUnits(user("REVIEWER"), "sa-pdpl", ["T_ART_1", "T_ART_2"]);
    expect(n).toBe(2);
    expect(repo.units.every((u) => u.approvalStatus === "APPROVED")).toBe(true);
    expect(audit.events.filter((e) => e.action === "SOURCE_UNIT_APPROVED")).toHaveLength(2);
  });

  it("is organization-scoped — a reviewer cannot approve another org's units", async () => {
    await service.persistDraft(user("REVIEWER", "org-a"), smallDraft());
    const n = await service.approveUnits(user("REVIEWER", "org-b"), "sa-pdpl", ["T_ART_1"]);
    expect(n).toBe(0);
    expect(repo.units.every((u) => u.approvalStatus === "DRAFT")).toBe(true);
  });

  it("ignores unknown keys and already-approved units", async () => {
    await service.persistDraft(user("REVIEWER"), smallDraft());
    await service.approveUnits(user("REVIEWER"), "sa-pdpl", ["T_ART_1"]);
    const n = await service.approveUnits(user("REVIEWER"), "sa-pdpl", ["T_ART_1", "GHOST"]);
    expect(n).toBe(0); // T_ART_1 already approved, GHOST unknown
  });
});
