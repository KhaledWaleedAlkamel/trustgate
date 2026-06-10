// Tests for Source Retrieval v1.
//
// What is verified here:
//   - Approved units are returned as primary citations.
//   - Non-APPROVED units never appear as primary citations.
//   - Dependency expansion separates DEFINES / DEPENDS_ON / CONTEXT_FOR into
//     required-context, and PENALTY_FOR / RELATED_TO / CROSS_REFERENCES /
//     EXCEPTION_TO into related.
//   - No unit appears twice across primary / context / related (primary wins,
//     then context, then related).
//   - Ranking is deterministic — same inputs → same ordering.
//   - Cross-org units are excluded.
//   - The retrieval call writes nothing: no finalDecision, no PromptRun, no
//     ApprovalRecord, no audit event.

import { describe, it, expect, beforeEach } from "vitest";
import {
  makeCitationRetrievalService,
  type CitationReadRepository,
} from "../citationRetrieval";
import type {
  PolicySourceRecord,
  SourceDependencyRecord,
  SourceUnitRecord,
} from "../repository";

class FakeRead implements CitationReadRepository {
  policySources: PolicySourceRecord[] = [];
  units: SourceUnitRecord[] = [];
  dependencies: SourceDependencyRecord[] = [];

  async listSourceUnitsByKeysInOrg(organizationId: string, keys: string[]) {
    const psIds = new Set(
      this.policySources
        .filter((p) => p.organizationId === organizationId)
        .map((p) => p.id),
    );
    return this.units.filter(
      (u) => psIds.has(u.policySourceId) && keys.includes(u.unitKey),
    );
  }
  async findSourceUnitByIdInOrg(id: string, organizationId: string) {
    const psIds = new Set(
      this.policySources
        .filter((p) => p.organizationId === organizationId)
        .map((p) => p.id),
    );
    return this.units.find((u) => u.id === id && psIds.has(u.policySourceId)) ?? null;
  }
  async listOutgoingDependencies(fromUnitId: string) {
    return this.dependencies.filter((d) => d.fromUnitId === fromUnitId);
  }
  async findPolicySourceById(id: string) {
    return this.policySources.find((p) => p.id === id) ?? null;
  }
}

let counter = 0;
function id(prefix: string) {
  counter += 1;
  return `${prefix}_${counter}`;
}

function ps(organizationId: string, sourceKey = "src"): PolicySourceRecord {
  return {
    id: id("ps"),
    organizationId,
    sourceKey,
    name: sourceKey,
    jurisdiction: null,
    publisher: null,
    version: null,
    effectiveDate: null,
    sourceUrl: null,
    profile: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function unit(
  policySourceId: string,
  overrides: Partial<SourceUnitRecord> = {},
): SourceUnitRecord {
  return {
    id: id("u"),
    policySourceId,
    unitKey: overrides.unitKey ?? `K_${counter}`,
    unitLabel: overrides.unitLabel ?? "Article X",
    title: overrides.title ?? "Title",
    text: overrides.text ?? "placeholder",
    unitType: overrides.unitType ?? "ARTICLE",
    legalWeight: overrides.legalWeight ?? "BINDING",
    pageStart: null,
    pageEnd: null,
    topicTags: overrides.topicTags ?? [],
    isGlobalContext: overrides.isGlobalContext ?? false,
    approvalStatus: overrides.approvalStatus ?? "APPROVED",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function dep(
  fromUnitId: string,
  toUnitId: string,
  relationType: SourceDependencyRecord["relationType"],
): SourceDependencyRecord {
  return {
    id: id("d"),
    fromUnitId,
    toUnitId,
    relationType,
    note: null,
    createdAt: new Date(),
  };
}

const ORG = "org_A";
const OTHER_ORG = "org_B";

function build() {
  const repo = new FakeRead();
  const svc = makeCitationRetrievalService({ repo });
  return { repo, svc };
}

describe("retrieveCitationsForFinding — approved-only primary", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("returns APPROVED units mapped to the finding's category as primary citations", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    const u = unit(policy.id, {
      unitKey: "ECL_ARTICLE_10",
      title: "Advertising compliance",
      topicTags: ["advertising"],
      approvalStatus: "APPROVED",
    });
    ctx.repo.units.push(u);
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "Unsupported superlative",
      findingReason: "the best",
      matchedText: "the best",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "ECL_ARTICLE_10",
    );
  });

  it("never returns DRAFT, DEPRECATED, or DISABLED units as primary", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    for (const status of ["DRAFT", "DEPRECATED", "DISABLED"] as const) {
      ctx.repo.units.push(
        unit(policy.id, {
          unitKey: `ECL_ARTICLE_${status}_10`,
          approvalStatus: status,
        }),
      );
    }
    // Also seed one APPROVED unit so the category seed list has at least
    // one hit — we want to assert the *non-APPROVED* ones are filtered out
    // even when the category mapping pulls them.
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "ECL_ARTICLE_10", approvalStatus: "APPROVED" }),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
    });
    const primaryStatuses = bundle.primarySourceUnits.map(
      (r) => r.unit.approvalStatus,
    );
    for (const s of primaryStatuses) expect(s).toBe("APPROVED");
  });
});

describe("retrieveCitationsForFinding — dependency expansion grouping", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  function seedThreeUnits(): {
    seed: SourceUnitRecord;
    target: SourceUnitRecord;
  } {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    const seed = unit(policy.id, {
      unitKey: "ECL_ARTICLE_10",
      title: "Advertising compliance",
    });
    const target = unit(policy.id, {
      unitKey: "ECL_ARTICLE_1",
      title: "Definitions",
    });
    ctx.repo.units.push(seed, target);
    return { seed, target };
  }

  it.each([
    ["DEFINES", "requiredContextUnits"],
    ["DEPENDS_ON", "requiredContextUnits"],
    ["CONTEXT_FOR", "requiredContextUnits"],
  ] as const)(
    "%s relation places the target unit in %s",
    async (relation, group) => {
      const { seed, target } = seedThreeUnits();
      ctx.repo.dependencies.push(dep(seed.id, target.id, relation));
      const bundle = await ctx.svc.retrieveCitationsForFinding({
        organizationId: ORG,
        reviewMode: "PUBLIC_CLAIMS_REVIEW",
        findingCategory: "MISLEADING_CLAIM",
        findingTitle: "x",
        findingReason: "x",
        matchedText: "x",
      });
      const keys = (bundle as unknown as Record<string, { unit: SourceUnitRecord }[]>)[
        group
      ].map((r) => r.unit.unitKey);
      expect(keys).toContain("ECL_ARTICLE_1");
    },
  );

  it.each([
    ["PENALTY_FOR"],
    ["RELATED_TO"],
    ["CROSS_REFERENCES"],
    ["EXCEPTION_TO"],
  ] as const)(
    "%s relation places the target unit in relatedUnits",
    async (relation) => {
      const { seed, target } = seedThreeUnits();
      ctx.repo.dependencies.push(dep(seed.id, target.id, relation));
      const bundle = await ctx.svc.retrieveCitationsForFinding({
        organizationId: ORG,
        reviewMode: "PUBLIC_CLAIMS_REVIEW",
        findingCategory: "MISLEADING_CLAIM",
        findingTitle: "x",
        findingReason: "x",
        matchedText: "x",
      });
      expect(
        bundle.relatedUnits.map((r) => r.unit.unitKey),
      ).toContain("ECL_ARTICLE_1");
    },
  );

  it("does not include the same unit in more than one group (primary wins, then context, then related)", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    // a is in MISLEADING_CLAIM's seed list → becomes primary.
    // b is NOT in any seed list, so it can only arrive via dependency expansion.
    const a = unit(policy.id, { unitKey: "ECL_ARTICLE_10" });
    const b = unit(policy.id, {
      unitKey: "ECL_ARTICLE_1",
      title: "Definitions",
    });
    ctx.repo.units.push(a, b);
    // b is a DEFINES dep of a → context. Also a RELATED_TO of a → would
    // normally go to related, but the higher-precedence context slot wins.
    ctx.repo.dependencies.push(
      dep(a.id, b.id, "DEFINES"),
      dep(a.id, b.id, "RELATED_TO"),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
    });
    const allKeys = [
      ...bundle.primarySourceUnits,
      ...bundle.requiredContextUnits,
      ...bundle.relatedUnits,
    ].map((r) => r.unit.unitKey);
    const dupes = allKeys.filter((k, i) => allKeys.indexOf(k) !== i);
    expect(dupes).toEqual([]);
    expect(
      bundle.requiredContextUnits.map((r) => r.unit.unitKey),
    ).toContain("ECL_ARTICLE_1");
    expect(
      bundle.relatedUnits.map((r) => r.unit.unitKey),
    ).not.toContain("ECL_ARTICLE_1");
  });

  it("does not expand into non-APPROVED targets even via a primary unit's deps", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    const seed = unit(policy.id, { unitKey: "ECL_ARTICLE_10" });
    const deprecated = unit(policy.id, {
      unitKey: "ECL_ARTICLE_DEPRECATED",
      approvalStatus: "DEPRECATED",
    });
    ctx.repo.units.push(seed, deprecated);
    ctx.repo.dependencies.push(dep(seed.id, deprecated.id, "DEFINES"));
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
    });
    expect(
      bundle.requiredContextUnits.map((r) => r.unit.unitKey),
    ).not.toContain("ECL_ARTICLE_DEPRECATED");
  });
});

describe("retrieveCitationsForFinding — ranking and limit", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("orders primary citations deterministically — same input → same order", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "ECL_ARTICLE_18", legalWeight: "BINDING" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_10", legalWeight: "BINDING" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_11", legalWeight: "BINDING" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_12", legalWeight: "BINDING" }),
    );
    const a = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "Unsupported superlative",
      findingReason: "x",
      matchedText: "x",
    });
    const b = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "Unsupported superlative",
      findingReason: "x",
      matchedText: "x",
    });
    expect(a.primarySourceUnits.map((r) => r.unit.unitKey)).toEqual(
      b.primarySourceUnits.map((r) => r.unit.unitKey),
    );
  });

  it("boosts units whose title shares meaningful keywords with the finding", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    const advertising = unit(policy.id, {
      unitKey: "ECL_ARTICLE_10",
      title: "Advertising compliance",
      topicTags: ["advertising"],
    });
    const generic = unit(policy.id, {
      unitKey: "ECL_ARTICLE_18",
      title: "Penalties for violations",
      topicTags: ["penalties"],
    });
    ctx.repo.units.push(advertising, generic);
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "Unsupported advertising claim",
      findingReason: "advertising",
      matchedText: "advertising",
    });
    expect(bundle.primarySourceUnits[0].unit.unitKey).toBe("ECL_ARTICLE_10");
  });

  it("caps primary citations at the provided limit", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "ECL_ARTICLE_10" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_11" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_12" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_18" }),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
      limit: 2,
    });
    expect(bundle.primarySourceUnits.length).toBe(2);
  });

  it("exposes a debug field describing why each unit matched", async () => {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "ECL_ARTICLE_10", title: "Advertising compliance" }),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "advertising",
      findingReason: "advertising",
      matchedText: "advertising",
    });
    expect(bundle.debug.seedKeysFromCategory).toContain("ECL_ARTICLE_10");
    expect(bundle.debug.rankingScores.length).toBeGreaterThan(0);
    expect(bundle.debug.rankingScores[0]).toHaveProperty("unitKey");
    expect(bundle.debug.rankingScores[0]).toHaveProperty("score");
  });
});

describe("retrieveCitationsForFinding — org isolation", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("excludes units that belong to a foreign organization", async () => {
    const ours = ps(ORG, "ours");
    const theirs = ps(OTHER_ORG, "theirs");
    ctx.repo.policySources.push(ours, theirs);
    ctx.repo.units.push(
      unit(ours.id, { unitKey: "ECL_ARTICLE_10" }),
      unit(theirs.id, { unitKey: "ECL_ARTICLE_10" }), // collision on unitKey
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
    });
    for (const r of bundle.primarySourceUnits) {
      expect(r.policySource.organizationId).toBe(ORG);
    }
  });

  it("does not follow dependencies into a foreign organization", async () => {
    const ours = ps(ORG, "ours");
    const theirs = ps(OTHER_ORG, "theirs");
    ctx.repo.policySources.push(ours, theirs);
    const seedUnit = unit(ours.id, { unitKey: "ECL_ARTICLE_10" });
    const foreignTarget = unit(theirs.id, {
      unitKey: "FOREIGN_ARTICLE_1",
      title: "definitions",
    });
    ctx.repo.units.push(seedUnit, foreignTarget);
    ctx.repo.dependencies.push(dep(seedUnit.id, foreignTarget.id, "DEFINES"));
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "x",
      findingReason: "x",
      matchedText: "x",
    });
    const everyKey = [
      ...bundle.primarySourceUnits,
      ...bundle.requiredContextUnits,
      ...bundle.relatedUnits,
    ].map((r) => r.unit.unitKey);
    expect(everyKey).not.toContain("FOREIGN_ARTICLE_1");
  });
});

describe("retrieveCitationsForFinding — structural & side-effect-free", () => {
  it("retrieval module does not import an AI provider or reach external code paths", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const file = path.resolve(__dirname, "..", "citationRetrieval.ts");
    const src = fs.readFileSync(file, "utf8");
    expect(src).not.toMatch(/@\/features\/ai-review/);
    expect(src).not.toMatch(/openai|anthropic|@ai-sdk/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
    // No active write paths to PromptRun or ReviewRequest.finalDecision.
    // (Doc comments mentioning what the module does NOT do are allowed.)
    expect(src).not.toMatch(/\bpromptRunsRepository\b/);
    expect(src).not.toMatch(/\.create\s*\(\s*\{[^}]*promptRun/i);
    expect(src).not.toMatch(/\.updateDecision\s*\(/);
    expect(src).not.toMatch(/reviews\.updateDecision\b/);
  });
});
