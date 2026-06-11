// Tests for the Internal Proposal & Commercial Commitments Policy seed and
// for the retrieval mappings that surface its units to relevant findings.

import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  seedInternalProposalPolicy,
  IPCP_SOURCE_KEY,
  IPCP_NAME,
  IPCP_PROFILE,
  IPCP_UNITS,
} from "../seed/internalProposalPolicy";
import { seedECommerceLaw } from "../seed/ecommerceLaw";
import {
  makeCitationRetrievalService,
  CATEGORY_TO_UNIT_KEYS,
} from "../citationRetrieval";
import {
  FakeSourcesRepository,
  makeFakeCitationReadRepo,
} from "@/tests/helpers/fakes";

const ORG = "org_seed_A";
const OTHER_ORG = "org_seed_B";

describe("seedInternalProposalPolicy — structural", () => {
  let repo: FakeSourcesRepository;
  beforeEach(() => {
    repo = new FakeSourcesRepository();
  });

  it("creates exactly one PolicySource for the internal proposal policy", async () => {
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    expect(repo.policySources).toHaveLength(1);
    const ps = repo.policySources[0];
    expect(ps.sourceKey).toBe(IPCP_SOURCE_KEY);
    expect(ps.name).toBe(IPCP_NAME);
    expect(ps.organizationId).toBe(ORG);
  });

  it("creates every expected SourceUnit (IPCP_*) under the policy source", async () => {
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    const expected = [
      "IPCP_DELIVERY_PROMISES",
      "IPCP_LIABILITY_RESPONSIBILITY",
      "IPCP_INDEFINITE_SUPPORT",
      "IPCP_EXTERNAL_AUTHORIZATION",
      "IPCP_ESCALATION_REQUIREMENTS",
    ];
    expect(repo.units.map((u) => u.unitKey).sort()).toEqual(expected.sort());
    expect(repo.units.length).toBe(IPCP_UNITS.length);
  });

  it("marks every IPCP unit APPROVED with INTERNAL_POLICY legal weight", async () => {
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    for (const u of repo.units) {
      expect(u.approvalStatus).toBe("APPROVED");
      expect(u.legalWeight).toBe("INTERNAL_POLICY");
    }
  });

  it("scopes every unit's owning PolicySource to the supplied organization", async () => {
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    const psId = repo.policySources[0].id;
    for (const u of repo.units) expect(u.policySourceId).toBe(psId);
    expect(repo.policySources[0].organizationId).toBe(ORG);
  });

  it("populates topicTags for keyword overlap (delivery, liability, support, authorization, escalation)", async () => {
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    const tagsByKey = new Map(
      repo.units.map((u) => [u.unitKey, u.topicTags] as const),
    );
    expect(tagsByKey.get("IPCP_DELIVERY_PROMISES")).toEqual(
      expect.arrayContaining(["delivery", "guarantee"]),
    );
    expect(tagsByKey.get("IPCP_LIABILITY_RESPONSIBILITY")).toEqual(
      expect.arrayContaining(["liability", "responsibility", "losses"]),
    );
    expect(tagsByKey.get("IPCP_INDEFINITE_SUPPORT")).toEqual(
      expect.arrayContaining(["support", "indefinite"]),
    );
    expect(tagsByKey.get("IPCP_EXTERNAL_AUTHORIZATION")).toEqual(
      expect.arrayContaining(["external use", "procurement"]),
    );
    expect(tagsByKey.get("IPCP_ESCALATION_REQUIREMENTS")).toEqual(
      expect.arrayContaining(["escalation"]),
    );
  });
});

describe("seedInternalProposalPolicy — [DEMO] labelling and authority disclaimers", () => {
  let repo: FakeSourcesRepository;
  beforeEach(async () => {
    repo = new FakeSourcesRepository();
    await seedInternalProposalPolicy({ sources: repo }, ORG);
  });

  it("PolicySource display name carries the [DEMO] / Draft marker", () => {
    const ps = repo.policySources[0];
    expect(ps.name).toMatch(/\[DEMO\]/);
    expect(ps.name).toMatch(/draft/i);
    expect(IPCP_NAME).toMatch(/\[DEMO\]/);
    expect(IPCP_NAME).toMatch(/draft/i);
  });

  it("PolicySource publisher field marks the source as a draft, not an approved company policy", () => {
    const ps = repo.policySources[0];
    expect(ps.publisher).toMatch(/\[DEMO\]/);
    expect(ps.publisher).toMatch(/not an approved/i);
  });

  it("document profile records: demo-only, not an approved real company policy, must be replaced before real pilot use", () => {
    const ps = repo.policySources[0];
    const profileText = `${ps.profile?.profileNotes ?? ""} ${ps.profile?.governingTextNote ?? ""}`;
    expect(profileText).toMatch(/demo[-\s]?only|\[DEMO\]/i);
    expect(profileText).toMatch(/not an? approved (real )?company policy/i);
    expect(profileText).toMatch(
      /demonstrate how internal policies can ground findings/i,
    );
    expect(profileText).toMatch(
      /replaced by manager[-\s]approved policy text before real pilot use/i,
    );
  });

  it("source file body documents the demo / draft nature of the policy", () => {
    const src = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "..",
        "features",
        "sources",
        "seed",
        "internalProposalPolicy.ts",
      ),
      "utf8",
    );
    expect(src).toMatch(/\[DEMO\]/);
    expect(src).toMatch(/NOT an approved real company policy/i);
    expect(src).toMatch(/manager-approved/i);
  });

  it("does not present itself as an official policy, legal authority, or compliance authority", () => {
    const src = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "..",
        "features",
        "sources",
        "seed",
        "internalProposalPolicy.ts",
      ),
      "utf8",
    );
    expect(src).not.toMatch(/\bofficial policy\b/i);
    expect(src).not.toMatch(/legal authority/i);
    expect(src).not.toMatch(/compliance authority/i);
  });
});

describe("seedInternalProposalPolicy — idempotency from prisma/seed.ts", () => {
  it("the prisma seed entry guards against re-seeding via existence check on (organizationId, sourceKey)", () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, "..", "..", "..", "prisma", "seed.ts"),
      "utf8",
    );
    expect(src).toMatch(/IPCP_SOURCE_KEY/);
    expect(src).toMatch(/seedInternalProposalPolicy/);
    expect(src).toMatch(
      /organizationId_sourceKey[\s\S]*sourceKey:\s*IPCP_SOURCE_KEY/,
    );
  });
});

describe("citation retrieval — internal policy units are surfaced for relevant categories", () => {
  let repo: FakeSourcesRepository;
  beforeEach(async () => {
    repo = new FakeSourcesRepository();
    await seedECommerceLaw({ sources: repo }, ORG);
    await seedInternalProposalPolicy({ sources: repo }, ORG);
  });

  function svc() {
    return makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo),
    });
  }

  function productionSvc() {
    return makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo),
      environment: { NODE_ENV: "production" },
    });
  }

  it("COMMERCIAL delivery guarantee finding surfaces the delivery-promises internal policy unit", async () => {
    const bundle = await svc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "ExampleCo guarantees delivery within 24 hours",
      matchedText: "guarantees delivery",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toContain("IPCP_DELIVERY_PROMISES");
  });

  it("test/demo-mode retrieval can return demo internal policy units", async () => {
    const testSvc = makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo),
      environment: { NODE_ENV: "test" },
    });
    const bundle = await testSvc.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "guarantees delivery within 24 hours",
      matchedText: "guarantees delivery",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "IPCP_DELIVERY_PROMISES",
    );
  });

  it("production-mode retrieval excludes demo internal policy units", async () => {
    const bundle = await productionSvc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "guarantees delivery within 24 hours",
      matchedText: "guarantees delivery",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys.some((k) => k.startsWith("IPCP_"))).toBe(false);
  });

  it("production-mode retrieval still returns official/non-demo ECL units", async () => {
    const bundle = await productionSvc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Delivery commitment",
      findingReason: "we will deliver",
      matchedText: "we will deliver",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toEqual(
      expect.arrayContaining(["ECL_ARTICLE_13", "ECL_ARTICLE_14"]),
    );
  });

  it("production demo-source exclusion is based on profile metadata, not display name alone", async () => {
    const policy = repo.policySources.find((p) => p.sourceKey === IPCP_SOURCE_KEY)!;
    policy.name = "Internal Proposal & Commercial Commitments Policy";
    policy.publisher = "Internal policy team";
    policy.profile = {
      ...IPCP_PROFILE,
      governingTextNote: "Internal policy source.",
      profileNotes: "Internal policy source.",
    };

    const bundle = await productionSvc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "guarantees delivery within 24 hours",
      matchedText: "guarantees delivery",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys.some((k) => k.startsWith("IPCP_"))).toBe(false);
  });

  it("COMMERCIAL free-support finding surfaces the indefinite-support internal policy unit", async () => {
    const bundle = await svc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Open-ended free support",
      findingReason: "free support forever for all enterprise customers",
      matchedText: "free support forever",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toContain("IPCP_INDEFINITE_SUPPORT");
  });

  it("LEGAL responsibility/loss finding surfaces the liability/responsibility unit", async () => {
    const bundle = await svc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "LEGAL_PRE_REVIEW",
      findingCategory: "LEGAL",
      findingTitle: "Open-ended responsibility for losses",
      findingReason: "accept full responsibility for any losses",
      matchedText: "any losses",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toContain("IPCP_LIABILITY_RESPONSIBILITY");
  });

  it("REGULATORY_COMPLIANCE 'approved for immediate use' finding surfaces the external-authorization unit", async () => {
    const bundle = await svc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Implies external authorization for use",
      findingReason: "approved for immediate procurement use",
      matchedText: "approved for immediate procurement use",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toContain("IPCP_EXTERNAL_AUTHORIZATION");
  });

  it("existing ECL retrieval still works: COMMERCIAL still returns ECL Articles 13 and 14", async () => {
    const bundle = await svc().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Delivery commitment",
      findingReason: "we will deliver",
      matchedText: "we will deliver",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(keys).toEqual(
      expect.arrayContaining(["ECL_ARTICLE_13", "ECL_ARTICLE_14"]),
    );
  });

  it("internal policy units in a different organization are not surfaced", async () => {
    // Seed IPCP in OTHER_ORG only; ORG keeps just ECL.
    const repo2 = new FakeSourcesRepository();
    await seedECommerceLaw({ sources: repo2 }, ORG);
    await seedInternalProposalPolicy({ sources: repo2 }, OTHER_ORG);
    const svc2 = makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo2),
    });
    const bundle = await svc2.retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "guarantees delivery",
      matchedText: "guarantees delivery",
    });
    const keys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    for (const k of keys) expect(k.startsWith("IPCP_")).toBe(false);
  });

  it("category map exposes LEGAL and REGULATORY_COMPLIANCE entries for internal policy units", () => {
    expect(CATEGORY_TO_UNIT_KEYS.LEGAL).toEqual(
      expect.arrayContaining([
        "IPCP_LIABILITY_RESPONSIBILITY",
        "IPCP_EXTERNAL_AUTHORIZATION",
        "IPCP_ESCALATION_REQUIREMENTS",
      ]),
    );
    expect(CATEGORY_TO_UNIT_KEYS.REGULATORY_COMPLIANCE).toEqual(
      expect.arrayContaining([
        "IPCP_EXTERNAL_AUTHORIZATION",
        "IPCP_ESCALATION_REQUIREMENTS",
      ]),
    );
  });
});

describe("internalProposalPolicy seed — structural and safety", () => {
  function read(rel: string): string {
    return fs.readFileSync(
      path.resolve(__dirname, "..", "..", "..", rel),
      "utf8",
    );
  }

  it("does not introduce a PDF, upload, workbench, embeddings, or vector module", () => {
    const src = read("features/sources/seed/internalProposalPolicy.ts");
    expect(src).not.toMatch(/pdf-parse|pdfjs-dist|pdftotext|mupdf|pdfminer/i);
    expect(src).not.toMatch(/upload|workbench/i);
    expect(src).not.toMatch(/createEmbedding|embeddings\.create|vectorSearch|vectorStore|pinecone|qdrant|weaviate|pgvector/i);
  });

  it("does not import an AI provider or call fetch()", () => {
    const src = read("features/sources/seed/internalProposalPolicy.ts");
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("avoids banned user-facing wording: legal approval, compliance certification, legal opinion, certify, automatic approval, chunk", () => {
    const src = read("features/sources/seed/internalProposalPolicy.ts");
    expect(src).not.toMatch(/legal approval/i);
    expect(src).not.toMatch(/compliance certification/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/\bcertify\b/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });

  it("production demo-source filtering does not introduce schema fields or migrations", () => {
    const schema = read("prisma/schema.prisma");
    expect(schema).not.toMatch(/allowDemoSources|demoSource|demoDraft/i);

    const migrationsDir = path.resolve(
      __dirname,
      "..",
      "..",
      "..",
      "prisma",
      "migrations",
    );
    const migrationFiles = fs
      .readdirSync(migrationsDir, { withFileTypes: true })
      .flatMap((entry) => {
        if (!entry.isDirectory()) return [];
        return fs.readdirSync(path.join(migrationsDir, entry.name)).map((file) =>
          path.join(migrationsDir, entry.name, file),
        );
      });
    for (const file of migrationFiles) {
      expect(fs.readFileSync(file, "utf8")).not.toMatch(
        /allowDemoSources|demoSource|demoDraft/i,
      );
    }
  });
});
