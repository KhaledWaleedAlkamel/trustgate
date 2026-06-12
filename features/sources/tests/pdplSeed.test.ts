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
import { seedNcaEccDemoSourceUnits } from "../seed/ncaEccDemo";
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
    expect(repo.units.filter((u) => u.unitKey.startsWith("PDPL_"))).toHaveLength(13);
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
        "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
        "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
        "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
        "PDPL_ARTICLE_15_DISCLOSURE",
        "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
        "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
      ].sort(),
    );
    expect(PDPL_UNITS).toHaveLength(13);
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
    expect(repo.units.filter((u) => u.unitKey.startsWith("PDPL_"))).toHaveLength(13);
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

  it("seeds Article 15 disclosure idempotently with official metadata and retrieval eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    const article15Units = repo.units.filter(
      (u) => u.unitKey === "PDPL_ARTICLE_15_DISCLOSURE",
    );
    expect(article15Units).toHaveLength(1);
    expect(article15Units[0]).toMatchObject({
      unitLabel: "Article 15",
      title: "Disclosure of personal data",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    expect(article15Units[0].topicTags).toEqual(
      expect.arrayContaining([
        "disclosure",
        "personal data",
        "sharing",
        "third-party access",
      ]),
    );

    const policySource = repo.policySources.find(
      (p) => p.id === article15Units[0].policySourceId,
    );
    expect(policySource).toMatchObject({
      sourceKey: PDPL_SOURCE_KEY,
      publisher: "Saudi Data & AI Authority (SDAIA)",
      sourceUrl:
        "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    });
    expect(policySource?.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
    });
  });

  it("seeds Article 10 collection and purpose limitation with official metadata and retrieval eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    const article10Units = repo.units.filter(
      (u) => u.unitKey === "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
    expect(article10Units).toHaveLength(1);
    expect(article10Units[0]).toMatchObject({
      unitLabel: "Article 10",
      title: "Collection source and purpose limitation",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    expect(article10Units[0].text).toContain(
      "may only collect Personal Data directly from the Data Subject",
    );
    expect(article10Units[0].topicTags).toEqual(
      expect.arrayContaining([
        "collection",
        "purpose limitation",
        "purpose change",
        "other purposes",
        "direct collection",
      ]),
    );

    const policySource = repo.policySources.find(
      (p) => p.id === article10Units[0].policySourceId,
    );
    expect(policySource).toMatchObject({
      sourceKey: PDPL_SOURCE_KEY,
      publisher: "Saudi Data & AI Authority (SDAIA)",
      sourceUrl:
        "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    });
    expect(policySource?.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
    });
  });

  it("creates Article 10 dependencies to Personal Data, Controller, and Processing definitions", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const article10 = byKey("PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION");
    for (const definitionKey of [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
    ]) {
      const definition = byKey(definitionKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: article10.id,
          toUnitId: definition.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
  });

  it("seeds Article 13 notice at collection with official metadata and retrieval eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    const article13Units = repo.units.filter(
      (u) => u.unitKey === "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );
    expect(article13Units).toHaveLength(1);
    expect(article13Units[0]).toMatchObject({
      unitLabel: "Article 13",
      title: "Notice at collection",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    expect(article13Units[0].text).toContain(
      "When collecting Personal Data",
    );
    expect(article13Units[0].topicTags).toEqual(
      expect.arrayContaining([
        "notice at collection",
        "transparency",
        "personal data collection",
        "notice details",
      ]),
    );

    const policySource = repo.policySources.find(
      (p) => p.id === article13Units[0].policySourceId,
    );
    expect(policySource).toMatchObject({
      sourceKey: PDPL_SOURCE_KEY,
      publisher: "Saudi Data & AI Authority (SDAIA)",
      sourceUrl:
        "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    });
    expect(policySource?.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
    });
  });

  it("creates Article 13 dependencies to definitions and Article 12 transparency", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const article13 = byKey("PDPL_ARTICLE_13_NOTICE_AT_COLLECTION");
    for (const dependencyKey of [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    ]) {
      const dependency = byKey(dependencyKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: article13.id,
          toUnitId: dependency.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
  });

  it("creates Article 15 dependencies to Personal Data and Disclosure definitions", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const article15 = byKey("PDPL_ARTICLE_15_DISCLOSURE");
    for (const definitionKey of [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
    ]) {
      const definition = byKey(definitionKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: article15.id,
          toUnitId: definition.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
  });

  it("seeds Article 19 security safeguards with official metadata and retrieval eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    const article19Units = repo.units.filter(
      (u) => u.unitKey === "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    );
    expect(article19Units).toHaveLength(1);
    expect(article19Units[0]).toMatchObject({
      unitLabel: "Article 19",
      title: "Security safeguards for personal data",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    expect(article19Units[0].text).toContain(
      "organizational, administrative and technical measures to protect Personal Data",
    );
    expect(article19Units[0].topicTags).toEqual(
      expect.arrayContaining([
        "security safeguards",
        "personal data",
        "technical measures",
        "transfer of personal data",
      ]),
    );

    const policySource = repo.policySources.find(
      (p) => p.id === article19Units[0].policySourceId,
    );
    expect(policySource).toMatchObject({
      sourceKey: PDPL_SOURCE_KEY,
      publisher: "Saudi Data & AI Authority (SDAIA)",
      sourceUrl:
        "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    });
    expect(policySource?.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
    });
  });

  it("creates Article 19 dependencies to Personal Data and Controller definitions", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const article19 = byKey("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
    for (const definitionKey of [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    ]) {
      const definition = byKey(definitionKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: article19.id,
          toUnitId: definition.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
  });

  it("seeds Article 20 breach notification with official metadata and retrieval eligibility", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);

    const article20Units = repo.units.filter(
      (u) => u.unitKey === "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
    expect(article20Units).toHaveLength(1);
    expect(article20Units[0]).toMatchObject({
      unitLabel: "Article 20",
      title: "Personal data breach notification",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    expect(article20Units[0].text).toContain(
      "Personal Data is leaked, damaged, or illegally accessed",
    );
    expect(article20Units[0].topicTags).toEqual(
      expect.arrayContaining([
        "breach notification",
        "personal data breach",
        "incident notification",
        "data leak",
      ]),
    );

    const policySource = repo.policySources.find(
      (p) => p.id === article20Units[0].policySourceId,
    );
    expect(policySource).toMatchObject({
      sourceKey: PDPL_SOURCE_KEY,
      publisher: "Saudi Data & AI Authority (SDAIA)",
      sourceUrl:
        "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
    });
    expect(policySource?.profile).toMatchObject({
      sourceType: "EXTERNAL_REGULATION",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
    });
  });

  it("creates Article 20 dependencies to definitions and Article 19 safeguards", async () => {
    await seedPdplDemoSourceUnits({ sources: repo }, ORG);
    const byKey = (key: string) => repo.units.find((u) => u.unitKey === key)!;
    const article20 = byKey("PDPL_ARTICLE_20_BREACH_NOTIFICATION");
    for (const dependencyKey of [
      "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
      "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    ]) {
      const dependency = byKey(dependencyKey);
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: article20.id,
          toUnitId: dependency.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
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

  it("sharing/disclosure privacy retrieval can return Article 15 with definition context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data disclosure to partners",
      findingReason:
        "Sharing, disclosure, access, or use of customer personal data by partners or third parties requires privacy review.",
      matchedText: "share customer personal data with selected partners",
    });
    const primaryKeys = bundle.primarySourceUnits.map((r) => r.unit.unitKey);
    expect(primaryKeys[0]).toBe("PDPL_ARTICLE_15_DISCLOSURE");
    expect(primaryKeys).not.toEqual(
      expect.arrayContaining(["ECL_ARTICLE_5"]),
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
      ]),
    );
  });

  it("personal-data protection retrieval prefers Article 19 safeguards with definition context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data safeguards",
      findingReason:
        "Customer personal data should be protected using organizational, administrative, and technical safeguards.",
      matchedText:
        "We protect customer personal data using organizational, administrative, and technical safeguards.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
      ]),
    );
  });

  it("purpose-change wording prefers Article 10 collection and purpose limitation", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data purpose change needs review",
      findingReason:
        "Customer personal data collected for account setup may be used for future marketing, analytics, partner recommendations, and product improvement.",
      matchedText:
        "We may use customer personal data collected for account setup for future marketing, analytics, partner recommendations, and product improvement.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
      ]),
    );
  });

  it("collection-source wording prefers Article 10 collection and purpose limitation", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data collection source needs review",
      findingReason:
        "Customer personal data may be collected from public sources and third-party partners for service improvement.",
      matchedText:
        "We may collect customer personal data from public sources and third-party partners for service improvement.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
  });

  it("notice-at-collection wording prefers Article 13 with transparency context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data collection notice may be incomplete",
      findingReason:
        "Customer personal data is collected without clear notice at collection or transparency details.",
      matchedText:
        "We collect customer personal data during signup.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
      ]),
    );
  });

  it("personal-data storage, processing, and transfer safeguards retrieve Article 19", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data protected during transfer",
      findingReason:
        "Customer personal data is protected during storage, processing, and transfer through technical and administrative measures.",
      matchedText:
        "Customer personal data is protected during storage, processing, and transfer through technical and administrative measures.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    );
  });

  it("breach notification wording prefers Article 20 with safeguards context", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data breach notification needs review",
      findingReason:
        "Customer personal data was exposed during a security incident and notification may be discretionary.",
      matchedText:
        "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      ]),
    );
  });

  it("unauthorized access wording prefers Article 20", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data breach notification needs review",
      findingReason:
        "A database containing user names, phone numbers, and location data was accessed without authorization and notification will be delayed.",
      matchedText:
        "A database containing user names, phone numbers, and location data was accessed without authorization, but notification will be delayed until our internal review is complete.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
  });

  it("privacy-policy availability wording still prefers Article 12 over Article 13", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PUBLIC_CLAIMS_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Privacy policy transparency",
      findingReason:
        "The privacy policy should be available before collecting personal data and explain collection purpose.",
      matchedText: "privacy policy available before collecting personal data",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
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

  it("production retrieval allows official PDPL Article 15", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Third-party disclosure of personal data",
      findingReason: "personal data is disclosed to selected partners",
      matchedText: "disclosed to selected partners",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_15_DISCLOSURE",
    );
  });

  it("production retrieval allows official PDPL Article 19", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data safeguards",
      findingReason: "personal data technical and administrative safeguards",
      matchedText: "personal data technical and administrative safeguards",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    );
  });

  it("production retrieval allows official PDPL Article 10", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data purpose change needs review",
      findingReason: "personal data collected for one purpose may be used for other purposes",
      matchedText: "personal data collected for account setup used for future marketing",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
  });

  it("production retrieval allows official PDPL Article 13", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data collection notice may be incomplete",
      findingReason: "personal data collection lacks notice at collection details",
      matchedText: "collect customer personal data during signup",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );
  });

  it("production retrieval allows official PDPL Article 20", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data breach notification needs review",
      findingReason: "personal data breach notification may be delayed",
      matchedText: "customer personal data was exposed and notification may be delayed",
    });
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
  });

  it("NCA/ECC cybersecurity compliance retrieval still prefers NCA ECC units over PDPL Article 19", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "NCA cybersecurity compliance claim needs evidence",
      findingReason:
        "The text claims NCA cybersecurity access requirements and privileged access safeguards.",
      matchedText:
        "fully compliant with NCA cybersecurity access requirements and privileged access management",
    });
    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    );
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).not.toContain(
      "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    );
  });

  it("partner disclosure retrieval still prefers PDPL Article 15 over Article 19", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Personal data disclosure to partners",
      findingReason:
        "Sharing, disclosure, access, or use of customer personal data by partners or third parties requires privacy review.",
      matchedText: "share customer personal data with selected partners",
    });
    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "PDPL_ARTICLE_15_DISCLOSURE",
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
