import { describe, it, expect, beforeEach } from "vitest";
import { makeSourcesService } from "../service";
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

async function buildSeeded() {
  const sources = new FakeSourcesRepository();
  await seedECommerceLaw({ sources }, ORG);
  const svc = makeSourcesService({ sources });
  return { sources, svc };
}

describe("sourcesService.retrieveForCategory", () => {
  it("MISLEADING_CLAIM returns Articles 10, 11, 12, and 18", async () => {
    const { svc } = await buildSeeded();
    const out = await svc.retrieveForCategory("MISLEADING_CLAIM");
    const keys = out.map((u) => u.unit.unitKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        "ECL_ARTICLE_10",
        "ECL_ARTICLE_11",
        "ECL_ARTICLE_12",
        "ECL_ARTICLE_18",
      ]),
    );
  });

  it("PRIVACY_CONFIDENTIALITY returns Articles 5 and 1 (Article 1 attached via dependency)", async () => {
    const { svc } = await buildSeeded();
    const out = await svc.retrieveForCategory("PRIVACY_CONFIDENTIALITY");
    const keys = out.map((u) => u.unit.unitKey);
    expect(keys).toEqual(expect.arrayContaining(["ECL_ARTICLE_5", "ECL_ARTICLE_1"]));
  });

  it("COMMERCIAL returns Articles 13 and 14", async () => {
    const { svc } = await buildSeeded();
    const out = await svc.retrieveForCategory("COMMERCIAL");
    const keys = out.map((u) => u.unit.unitKey);
    expect(keys).toEqual(expect.arrayContaining(["ECL_ARTICLE_13", "ECL_ARTICLE_14"]));
  });

  it("excludes DEPRECATED and DISABLED SourceUnits", async () => {
    const { svc, sources } = await buildSeeded();
    // Mark Article 5 as DEPRECATED and Article 1 as DISABLED.
    const a5 = sources.units.find((u) => u.unitKey === "ECL_ARTICLE_5")!;
    const a1 = sources.units.find((u) => u.unitKey === "ECL_ARTICLE_1")!;
    a5.approvalStatus = "DEPRECATED";
    a1.approvalStatus = "DISABLED";

    const out = await svc.retrieveForCategory("PRIVACY_CONFIDENTIALITY");
    const keys = out.map((u) => u.unit.unitKey);
    expect(keys).not.toContain("ECL_ARTICLE_5");
    expect(keys).not.toContain("ECL_ARTICLE_1");
  });

  it("dependency expansion attaches Article 1 when Article 5 is the seed", async () => {
    const { svc } = await buildSeeded();
    const out = await svc.retrieveForUnitKeys(["ECL_ARTICLE_5"]);
    const keys = out.map((u) => u.unit.unitKey);
    expect(keys).toContain("ECL_ARTICLE_1");
  });

  it("returned items carry document name, unit label, title, page range, unitType, legalWeight, approvalStatus", async () => {
    const { svc } = await buildSeeded();
    const out = await svc.retrieveForCategory("MISLEADING_CLAIM");
    for (const item of out) {
      expect(item.policySource.name.length).toBeGreaterThan(0);
      expect(item.unit.unitLabel.length).toBeGreaterThan(0);
      expect(item.unit.title.length).toBeGreaterThan(0);
      expect(typeof item.unit.unitType).toBe("string");
      expect(typeof item.unit.legalWeight).toBe("string");
      expect(item.unit.approvalStatus).toBe("APPROVED");
    }
  });
});
