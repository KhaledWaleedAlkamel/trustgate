import { describe, it, expect, beforeEach } from "vitest";
import { seedECommerceLaw } from "../seed/ecommerceLaw";
import type {
  CreatePolicySourceInput,
  CreateSourceDependencyInput,
  CreateSourceUnitInput,
  PolicySourceRecord,
  SourceDependencyRecord,
  SourcesRepository,
  SourceUnitRecord,
} from "../repository";

class FakeSourcesRepository implements SourcesRepository {
  policySources: PolicySourceRecord[] = [];
  units: SourceUnitRecord[] = [];
  dependencies: SourceDependencyRecord[] = [];
  private n = 0;

  async createPolicySource(input: CreatePolicySourceInput) {
    this.n += 1;
    const r: PolicySourceRecord = {
      id: `ps_${this.n}`,
      organizationId: input.organizationId,
      sourceKey: input.sourceKey,
      name: input.name,
      jurisdiction: input.jurisdiction ?? null,
      publisher: input.publisher ?? null,
      version: input.version ?? null,
      effectiveDate: input.effectiveDate ?? null,
      sourceUrl: input.sourceUrl ?? null,
      profile: input.profile ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.policySources.push(r);
    return r;
  }

  async createSourceUnit(input: CreateSourceUnitInput) {
    this.n += 1;
    const r: SourceUnitRecord = {
      id: `u_${this.n}`,
      policySourceId: input.policySourceId,
      unitKey: input.unitKey,
      unitLabel: input.unitLabel,
      title: input.title,
      text: input.text,
      unitType: input.unitType,
      legalWeight: input.legalWeight,
      pageStart: input.pageStart ?? null,
      pageEnd: input.pageEnd ?? null,
      topicTags: input.topicTags ?? [],
      isGlobalContext: input.isGlobalContext ?? false,
      approvalStatus: input.approvalStatus ?? "APPROVED",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.units.push(r);
    return r;
  }

  async createSourceDependency(input: CreateSourceDependencyInput) {
    this.n += 1;
    const r: SourceDependencyRecord = {
      id: `d_${this.n}`,
      fromUnitId: input.fromUnitId,
      toUnitId: input.toUnitId,
      relationType: input.relationType,
      note: input.note ?? null,
      createdAt: new Date(),
    };
    this.dependencies.push(r);
    return r;
  }

  async findPolicySourceById(id: string) {
    return this.policySources.find((p) => p.id === id) ?? null;
  }
  async findPolicySourceByKeyInOrg(organizationId: string, sourceKey: string) {
    return (
      this.policySources.find(
        (p) => p.organizationId === organizationId && p.sourceKey === sourceKey,
      ) ?? null
    );
  }
  async findSourceUnitById(id: string) {
    return this.units.find((u) => u.id === id) ?? null;
  }
  async findSourceUnitByKey(policySourceId: string, unitKey: string) {
    return (
      this.units.find((u) => u.policySourceId === policySourceId && u.unitKey === unitKey) ??
      null
    );
  }
  async listSourceUnitsByKeys(unitKeys: string[]) {
    return this.units.filter((u) => unitKeys.includes(u.unitKey));
  }
  async listOutgoingDependencies(fromUnitId: string) {
    return this.dependencies.filter((d) => d.fromUnitId === fromUnitId);
  }
}

const ORG = "org_seed_A";

describe("seedECommerceLaw", () => {
  let repo: FakeSourcesRepository;
  beforeEach(() => {
    repo = new FakeSourcesRepository();
  });

  it("creates exactly one PolicySource for ECL", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    expect(repo.policySources).toHaveLength(1);
    const ps = repo.policySources[0];
    expect(ps.sourceKey).toMatch(/ecommerce/i);
    expect(ps.organizationId).toBe(ORG);
  });

  it("stores a document profile on the PolicySource", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    const ps = repo.policySources[0];
    expect(ps.profile).toMatchObject({
      sourceType: "LAW",
      structureType: "ARTICLE_BASED",
      defaultUnitType: "ARTICLE",
      hasChapters: false,
      hasDefinitions: true,
      hasExamples: false,
      dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
      citationStyle: "ARTICLE_AND_PAGE",
    });
    expect(typeof ps.profile?.governingTextNote).toBe("string");
  });

  it("creates 26 SourceUnit records (ECL_ARTICLE_1 through ECL_ARTICLE_26)", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    expect(repo.units).toHaveLength(26);
    for (let n = 1; n <= 26; n++) {
      const u = repo.units.find((x) => x.unitKey === `ECL_ARTICLE_${n}`);
      expect(u, `missing ECL_ARTICLE_${n}`).toBeDefined();
      expect(u!.approvalStatus).toBe("APPROVED");
    }
  });

  it("marks Article 1 as DEFINITIONS and global context", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    const a1 = repo.units.find((u) => u.unitKey === "ECL_ARTICLE_1");
    expect(a1).toBeDefined();
    expect(a1!.unitType).toBe("DEFINITIONS");
    expect(a1!.isGlobalContext).toBe(true);
  });

  it("marks Article 24 as cross-law context", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    const a24 = repo.units.find((u) => u.unitKey === "ECL_ARTICLE_24");
    expect(a24).toBeDefined();
    expect(a24!.unitType).toBe("CROSS_LAW_CONTEXT");
  });

  it("creates dependencies: Article 12 depends on 10, 11, and 18", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    const a12 = repo.units.find((u) => u.unitKey === "ECL_ARTICLE_12")!;
    const outgoing = repo.dependencies.filter((d) => d.fromUnitId === a12.id);
    const toKeys = outgoing.map(
      (d) => repo.units.find((u) => u.id === d.toUnitId)!.unitKey,
    );
    expect(toKeys).toEqual(
      expect.arrayContaining(["ECL_ARTICLE_10", "ECL_ARTICLE_11", "ECL_ARTICLE_18"]),
    );
  });

  it("creates dependencies for Article 5 → Article 1, and Article 14 related to Article 13", async () => {
    await seedECommerceLaw({ sources: repo }, ORG);
    const byKey = (k: string) => repo.units.find((u) => u.unitKey === k)!;
    const a5 = byKey("ECL_ARTICLE_5");
    const a14 = byKey("ECL_ARTICLE_14");

    const a5Out = repo.dependencies.filter((d) => d.fromUnitId === a5.id);
    expect(
      a5Out.map((d) => byKey("ECL_ARTICLE_1").id === d.toUnitId).some(Boolean),
    ).toBe(true);

    const a14Out = repo.dependencies.filter((d) => d.fromUnitId === a14.id);
    expect(a14Out.find((d) => d.relationType === "RELATED_TO")).toBeDefined();
  });
});
