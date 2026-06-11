import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  makeCitationRetrievalService,
} from "../citationRetrieval";
import {
  PDPL_SOURCE_KEY,
  PDPL_UNITS,
  seedPdplDemoSourceUnits,
} from "../seed/pdplDemo";
import { seedECommerceLaw } from "../seed/ecommerceLaw";
import { seedInternalProposalPolicy } from "../seed/internalProposalPolicy";
import {
  FakeSourcesRepository,
  makeFakeCitationReadRepo,
} from "@/tests/helpers/fakes";

const ORG = "org_pdpl_A";

describe("seedPdplDemoSourceUnits", () => {
  let repo: FakeSourcesRepository;

  beforeEach(() => {
    repo = new FakeSourcesRepository();
  });

  it("is idempotent by organization and source key", async () => {
    const first = await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const second = await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(repo.policySources.filter((p) => p.sourceKey === PDPL_SOURCE_KEY)).toHaveLength(1);
    expect(repo.units.filter((u) => u.unitKey.startsWith("PDPL_"))).toHaveLength(8);
  });

  it("stores official URL, publisher, hash/version metadata, and verified-for-demo status", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const ps = repo.policySources.find((p) => p.sourceKey === PDPL_SOURCE_KEY)!;
    expect(ps.name).toBe("Personal Data Protection Law");
    expect(ps.publisher).toBe("Saudi Data & AI Authority (SDAIA)");
    expect(ps.sourceUrl).toBe(
      "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    );
    expect(ps.version).toContain("V2");
    expect(ps.version).toContain("23 April 2023");
    expect(ps.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
      fileHash:
        "f832f3024543ddf3efdbabbae14d6b302d07fcde8e3e9bb2ef7abbeb84b0790c",
      language: "English",
    });
    expect(`${ps.profile?.governingTextNote ?? ""} ${ps.profile?.profileNotes ?? ""}`).toMatch(
      /Arabic governing text verification pending/i,
    );
  });

  it("seeds exactly the expected PDPL demo source units", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    expect(repo.units.map((u) => u.unitKey).sort()).toEqual(
      [
        "PDPL_ARTICLE_1_DEFINITIONS",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
        "PDPL_ARTICLE_1_SENSITIVE_DATA_DEFINITION",
        "PDPL_ARTICLE_5_CONSENT",
        "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
      ].sort(),
    );
    expect(PDPL_UNITS).toHaveLength(8);
  });

  it("marks units APPROVED for retrieval/citation eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    for (const unit of repo.units) {
      expect(unit.approvalStatus).toBe("APPROVED");
      expect(unit.legalWeight).toBe("BINDING");
    }
  });

  it("marks Article 1 as definitions and global context", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const article1 = repo.units.find((u) => u.unitKey === "PDPL_ARTICLE_1_DEFINITIONS")!;
    expect(article1.unitType).toBe("DEFINITIONS");
    expect(article1.isGlobalContext).toBe(true);
    expect(article1.topicTags).toEqual(
      expect.arrayContaining(["definitions", "personal data", "processing"]),
    );
  });

  it("seeds narrow Article 1 definition units for retrieval/citation eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const expectedKeys = [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
      "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
      "PDPL_ARTICLE_1_SENSITIVE_DATA_DEFINITION",
      "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    ];
    for (const key of expectedKeys) {
      const unit = repo.units.find((u) => u.unitKey === key);
      expect(unit).toMatchObject({
        unitType: "DEFINITIONS",
        approvalStatus: "APPROVED",
        legalWeight: "BINDING",
      });
      expect(unit?.isGlobalContext).toBe(true);
    }
  });

  it("backfills narrow Article 1 definition units when the PDPL source already exists", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    repo.units = repo.units.filter(
      (u) => !u.unitKey.startsWith("PDPL_ARTICLE_1_") || u.unitKey === "PDPL_ARTICLE_1_DEFINITIONS",
    );
    repo.dependencies = [];

    const backfill = await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    expect(backfill.created).toBe(false);
    expect(repo.policySources.filter((p) => p.sourceKey === PDPL_SOURCE_KEY)).toHaveLength(1);
    expect(repo.units.filter((u) => u.unitKey.startsWith("PDPL_"))).toHaveLength(8);
    expect(repo.units.map((u) => u.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
        "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
        "PDPL_ARTICLE_1_SENSITIVE_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      ]),
    );
  });

  it("creates dependencies from Article 5 and Article 12 to narrow Article 1 definitions", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const expectDependency = (fromKey: string, toKey: string) => {
      const from = byKey(fromKey);
      const to = byKey(toKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: from.id,
          toUnitId: to.id,
          relationType: "DEPENDS_ON",
        }),
      );
    };
    expectDependency("PDPL_ARTICLE_5_CONSENT", "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION");
    expectDependency("PDPL_ARTICLE_5_CONSENT", "PDPL_ARTICLE_1_PROCESSING_DEFINITION");
    expectDependency("PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY", "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION");
    expectDependency("PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY", "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS");
  });

  it("makes Disclosure and Personal Data definitions available for future Article 15 dependencies", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    expect(repo.units.map((u) => u.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      ]),
    );
  });
});

describe("PDPL demo source retrieval", () => {
  let repo: FakeSourcesRepository;

  beforeEach(async () => {
    repo = new FakeSourcesRepository();
    await seedECommerceLaw({ sources: repo }, ORG);
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
  });

  function retrieval(environment: { NODE_ENV?: string } = { NODE_ENV: "test" }) {
    return makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo),
      environment,
    });
  }

  it("privacy/consent retrieval can return Article 5 with narrow Article 1 definitions as required context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Consent required for personal data processing",
      findingReason: "processing personal data requires consent",
      matchedText: "consent",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_5_CONSENT",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
      ]),
    );
  });

  it("privacy notice/transparency retrieval can return Article 12 with narrow Article 1 definitions as required context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Privacy policy transparency",
      findingReason: "privacy policy should explain collection and rights",
      matchedText: "privacy policy",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      ]),
    );
  });

  it("production retrieval allows official PDPL source units", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Consent required for personal data processing",
      findingReason: "processing personal data requires consent",
      matchedText: "consent",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_5_CONSENT",
    );
  });

  it("production retrieval still blocks demo/draft internal policy source units", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Guaranteed delivery",
      findingReason: "guarantees delivery",
      matchedText: "guarantees delivery",
    });
    expect(bundle.primarySourceUnits.some((r) => r.unit.unitKey.startsWith("IPCP_"))).toBe(false);
  });
});

describe("PDPL demo seed — structural safety", () => {
  function read(rel: string): string {
    return fs.readFileSync(path.resolve(__dirname, "..", "..", "..", rel), "utf8");
  }

  it("does not introduce schema fields or migrations", () => {
    const schema = read("prisma/schema.prisma");
    expect(schema).not.toMatch(/PDPL_ARTICLE_1_DEFINITIONS|verified for demo|pilotApprover/i);
    const migrationRoot = path.resolve(__dirname, "..", "..", "..", "prisma", "migrations");
    for (const dir of fs.readdirSync(migrationRoot, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      for (const file of fs.readdirSync(path.join(migrationRoot, dir.name))) {
        expect(fs.readFileSync(path.join(migrationRoot, dir.name, file), "utf8")).not.toMatch(
          /PDPL_ARTICLE_1_DEFINITIONS|verified for demo|pilotApprover/i,
        );
      }
    }
  });

  it("does not touch finalDecision logic or external provider/upload/workbench paths", () => {
    const src = read("features/sources/seed/pdplDemo.ts");
    expect(src).not.toMatch(/finalDecision|updateDecision|ApprovalRecord/);
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative|fetch\s*\(/i);
    expect(src).not.toMatch(/pdf-parse|pdfjs-dist|pdftotext|mupdf|pdfminer|upload|workbench/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });
});
