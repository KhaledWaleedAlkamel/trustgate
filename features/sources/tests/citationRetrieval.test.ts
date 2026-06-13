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

describe("retrieveCitationsForFinding — privacy primary signal pruning", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  // Helper: seed the full PRIVACY_CONFIDENTIALITY map so the ranker has
  // every keyed candidate. The pruner is what we're really testing.
  function seedAllPrivacyUnits() {
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    const keys = [
      "ECL_ARTICLE_5",
      "PDPL_ARTICLE_5_CONSENT",
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
      "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
      "PDPL_ARTICLE_15_DISCLOSURE",
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
      "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
      "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    ];
    for (const unitKey of keys) {
      ctx.repo.units.push(
        unit(policy.id, { unitKey, title: unitKey, topicTags: [unitKey] }),
      );
    }
  }

  it("simple account-setup collection: locks to Article 13 and never drags in Article 15/19, NCA ECC, or ECL 5", async () => {
    seedAllPrivacyUnits();
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data collection notice may be incomplete",
      findingReason:
        "Personal data collection statements may need clearer notice-at-collection and transparency details.",
      matchedText:
        "collect customer personal data during account setup to create and manage the customer account",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    // The notice-at-collection lock fires on "notice may be incomplete" in
    // the title, so we expect a tight single-source result.
    expect(keys).toEqual(["PDPL_ARTICLE_13_NOTICE_AT_COLLECTION"]);
    // Explicit anti-dumping assertions — the manual-test offenders.
    expect(keys).not.toContain("PDPL_ARTICLE_15_DISCLOSURE");
    expect(keys).not.toContain("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
    expect(keys).not.toContain("PDPL_ARTICLE_5_CONSENT");
    expect(keys).not.toContain("NCA_ECC_2_7_DATA_INFORMATION_PROTECTION");
    expect(keys).not.toContain("NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY");
    expect(keys).not.toContain("ECL_ARTICLE_5");
  });

  it("when no lock fires, prunes Article 15/19/5 and NCA ECC units that have no signal in the text", async () => {
    seedAllPrivacyUnits();
    // Construct a privacy finding whose title/reason/matchedText avoid every
    // collapse-to-single lock phrase ("notice may be incomplete", "privacy
    // policy", "future marketing", "share with partners", "safeguards", etc.)
    // so the top-8 list reaches the pruner intact.
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data referenced",
      findingReason: "Statements about personal data trigger privacy-law review.",
      matchedText: "personal data",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    // Universal anchors stay; gated keys without signals are pruned.
    expect(keys).not.toContain("PDPL_ARTICLE_15_DISCLOSURE");
    expect(keys).not.toContain("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
    expect(keys).not.toContain("PDPL_ARTICLE_5_CONSENT");
    expect(keys).not.toContain("NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT");
    expect(keys).not.toContain("NCA_ECC_2_7_DATA_INFORMATION_PROTECTION");
    expect(keys).not.toContain("NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY");
    expect(keys).not.toContain("ECL_ARTICLE_5");
    // Pruner never empties the list — at least one anchor survives.
    expect(keys.length).toBeGreaterThan(0);
  });

  it("purpose-change wording still locks to PDPL Article 10 as primary", async () => {
    seedAllPrivacyUnits();
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data purpose change needs review",
      findingReason:
        "Using or processing personal data for purposes beyond the collection context requires purpose-limitation review.",
      matchedText:
        "use customer personal data collected during account setup for future marketing and analytics",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toEqual(["PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION"]);
  });

  it("partner/disclosure wording still locks to PDPL Article 15 as primary", async () => {
    seedAllPrivacyUnits();
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data disclosure to partners",
      findingReason:
        "Sharing, disclosure, access, or use of customer personal data by partners or third parties requires privacy review.",
      matchedText: "share customer personal data with selected partners",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toEqual(["PDPL_ARTICLE_15_DISCLOSURE"]);
  });

  it("safeguards wording still locks to PDPL Article 19 as primary", async () => {
    seedAllPrivacyUnits();
    // Text must avoid the partner-disclosure verb set (use/access/share/
    // disclose/partner/third-part) so the safeguards lock can fire ahead of
    // partner-disclosure in the lock chain.
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data safeguards claim needs review",
      findingReason:
        "Claims about safeguards or protection measures for personal data require review against the applicable personal-data safeguards source unit.",
      matchedText:
        "protect customer personal data with organizational, administrative, and technical safeguards",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toEqual(["PDPL_ARTICLE_19_SECURITY_SAFEGUARDS"]);
  });

  it("non-privacy categories are not touched by privacy pruning", async () => {
    // A misleading-claim finding with the full ECL seed list must still
    // return its category-matched primaries unchanged.
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "ECL_ARTICLE_10", title: "Advertising compliance" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_11", title: "Disclosures" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_12", title: "Transparency" }),
      unit(policy.id, { unitKey: "ECL_ARTICLE_18", title: "Penalties" }),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "MISLEADING_CLAIM",
      findingTitle: "Unsupported claim",
      findingReason: "x",
      matchedText: "x",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey).sort();
    expect(keys).toEqual([
      "ECL_ARTICLE_10",
      "ECL_ARTICLE_11",
      "ECL_ARTICLE_12",
      "ECL_ARTICLE_18",
    ]);
  });

  it("defensive floor: if pruning would empty primaries, the original list is preserved", async () => {
    // Seed only gated units (no Article 12 / 13 anchor) with no signals
    // present in the finding text. The pruner would otherwise return [].
    const policy = ps(ORG);
    ctx.repo.policySources.push(policy);
    ctx.repo.units.push(
      unit(policy.id, { unitKey: "PDPL_ARTICLE_15_DISCLOSURE" }),
      unit(policy.id, { unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS" }),
    );
    const bundle = await ctx.svc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data referenced",
      findingReason: "x",
      matchedText: "personal data",
    });
    expect(bundle.primarySourceUnits.length).toBeGreaterThan(0);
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
