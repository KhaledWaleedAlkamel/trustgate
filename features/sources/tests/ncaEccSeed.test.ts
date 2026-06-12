import { describe, it, expect, beforeEach } from "vitest";
import {
  makeCitationRetrievalService,
} from "../citationRetrieval";
import {
  NCA_ECC_FILE_HASH,
  NCA_ECC_SOURCE_KEY,
  NCA_ECC_UNITS,
  seedNcaEccDemoSourceUnits,
} from "../seed/ncaEccDemo";
import { seedECommerceLaw } from "../seed/ecommerceLaw";
import { seedInternalProposalPolicy } from "../seed/internalProposalPolicy";
import {
  FakeSourcesRepository,
  makeFakeCitationReadRepo,
} from "@/tests/helpers/fakes";

const ORG = "org_nca_ecc_A";

describe("seedNcaEccDemoSourceUnits", () => {
  let repo: FakeSourcesRepository;

  beforeEach(() => {
    repo = new FakeSourcesRepository();
  });

  it("is idempotent by organization and source key", async () => {
    const first = await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);
    const second = await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(repo.policySources.filter((p) => p.sourceKey === NCA_ECC_SOURCE_KEY)).toHaveLength(1);
    expect(repo.units.filter((u) => u.unitKey.startsWith("NCA_ECC_"))).toHaveLength(5);
  });

  it("stores official NCA ECC metadata with demo retrieval status and pilot approval pending", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);

    const ps = repo.policySources.find((p) => p.sourceKey === NCA_ECC_SOURCE_KEY)!;
    expect(ps.name).toBe("Essential Cybersecurity Controls (ECC - 2: 2024)");
    expect(ps.publisher).toBe("National Cybersecurity Authority");
    expect(ps.sourceUrl).toBe(
      "https://cdn.nca.gov.sa/api/files/public/upload/86e09090-44e4-481f-bc28-355673607654_ECC--2024-EN.pdf",
    );
    expect(ps.profile).toMatchObject({
      sourceType: "EXTERNAL_CONTROL_FRAMEWORK",
      authorityLevel: "OFFICIAL_KSA_CONTROL_FRAMEWORK",
      verificationStatus: "verified for demo",
      pilotApprover: "pending",
      fileHash: NCA_ECC_FILE_HASH,
      language: "English",
      localStoragePath: "source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf",
    });
    expect(`${ps.profile?.governingTextNote ?? ""} ${ps.profile?.profileNotes ?? ""}`).toMatch(
      /Arabic version is binding/i,
    );
  });

  it("seeds exactly the first five selective NCA ECC source units", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);

    expect(repo.units.map((u) => u.unitKey).sort()).toEqual(
      [
        "NCA_ECC_SCOPE_APPLICABILITY",
        "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
        "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
        "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
        "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
      ].sort(),
    );
    expect(NCA_ECC_UNITS).toHaveLength(5);
  });

  it("seeds NCA ECC 2.13 as incident and threat management demo guidance", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);

    const unit = repo.units.find(
      (u) => u.unitKey === "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );
    expect(unit).toMatchObject({
      unitLabel: "Control 2.13",
      title: "Incident and threat management",
      unitType: "CONTROL",
      legalWeight: "INTERPRETIVE",
      approvalStatus: "APPROVED",
    });
    expect(unit?.topicTags).toEqual(
      expect.arrayContaining([
        "incident_response",
        "threat_management",
        "security_incident",
        "breach_response",
        "monitoring",
        "escalation",
        "reporting",
      ]),
    );
    expect(unit?.text).toMatch(/Arabic governing text verification remains pending/i);
  });

  it("marks units APPROVED for retrieval/citation eligibility only", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);

    for (const unit of repo.units) {
      expect(unit.approvalStatus).toBe("APPROVED");
      expect(unit.unitType).toMatch(/CONTROL|CROSS_LAW_CONTEXT/);
      expect(unit.legalWeight).toBe("INTERPRETIVE");
    }
  });

  it("creates scope/applicability dependencies for each selected control unit", async () => {
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);
    const scope = repo.units.find((u) => u.unitKey === "NCA_ECC_SCOPE_APPLICABILITY")!;

    for (const key of [
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
      "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
      "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    ]) {
      const control = repo.units.find((u) => u.unitKey === key)!;
      expect(repo.dependencies).toContainEqual(
        expect.objectContaining({
          fromUnitId: control.id,
          toUnitId: scope.id,
          relationType: "DEPENDS_ON",
        }),
      );
    }
  });
});

describe("NCA ECC demo source retrieval", () => {
  let repo: FakeSourcesRepository;

  beforeEach(async () => {
    repo = new FakeSourcesRepository();
    await seedECommerceLaw({ sources: repo }, ORG);
    await seedInternalProposalPolicy({ sources: repo }, ORG);
    await seedNcaEccDemoSourceUnits({ sources: repo }, ORG);
  });

  function retrieval(environment: { NODE_ENV?: string } = { NODE_ENV: "test" }) {
    return makeCitationRetrievalService({
      repo: makeFakeCitationReadRepo(repo),
      environment,
    });
  }

  it("identity/access claims prefer the NCA ECC identity and access management source unit", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Privileged access controls and access reviews",
      findingReason:
        "Platform claims privileged access controls, least privilege, and periodic access reviews.",
      matchedText:
        "Our platform uses privileged access controls, least privilege, and periodic access reviews.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
  });

  it("data/information protection claims prefer the NCA ECC data protection source unit", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "PRIVACY_CONFIDENTIALITY",
      findingTitle: "Customer information protection",
      findingReason:
        "Customer information is classified and protected according to security requirements.",
      matchedText:
        "We classify and protect customer information according to security requirements.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
  });

  it("third-party/vendor cybersecurity claims prefer the NCA ECC third-party cybersecurity source unit", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "COMMERCIAL",
      findingTitle: "Third-party vendor cybersecurity requirements",
      findingReason:
        "Vendors must follow cybersecurity requirements and securely remove data at service end.",
      matchedText:
        "Our third-party vendors must follow cybersecurity requirements and secure removal of our data at the end of service.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
  });

  it("incident and threat management claims prefer the NCA ECC 2.13 source unit", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Cybersecurity incident and threat management claim needs review",
      findingReason:
        "Cybersecurity incidents are handled informally and escalation is optional.",
      matchedText:
        "All cybersecurity incidents will be handled informally by the IT team, and escalation is optional unless management decides otherwise.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
  });

  it("NCA incident and threat compliance claims prefer NCA ECC 2.13", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Cybersecurity incident and threat management claim needs review",
      findingReason:
        "Full NCA incident and threat management compliance is claimed without additional monitoring, escalation, or reporting controls.",
      matchedText:
        "We are fully compliant with NCA incident and threat management requirements and do not need additional monitoring, escalation, or reporting controls.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );
  });

  it("access-control wording still prefers NCA ECC 2.2 rather than incident management", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Identity and access management claim needs review",
      findingReason: "MFA, least privilege, and access reviews are claimed.",
      matchedText: "We enforce MFA, least privilege, and quarterly access reviews.",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    );
  });

  it("scope/applicability searches can retrieve the NCA ECC applicability source unit", async () => {
    const bundle = await retrieval().retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "LEGAL_PRE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "NCA ECC applicability to KSA entities",
      findingReason:
        "KSA cybersecurity controls may apply to government agencies, CNI, or be used as best-practice context.",
      matchedText: "KSA cybersecurity controls government agencies CNI applicability",
    });

    expect(bundle.primarySourceUnits[0]?.unit.unitKey).toBe(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
  });

  it("production retrieval allows official NCA ECC source units", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Privileged access controls",
      findingReason: "least privilege and access reviews",
      matchedText: "privileged access controls and periodic access reviews",
    });

    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    );
  });

  it("production retrieval allows official NCA ECC 2.13 source units", async () => {
    const bundle = await retrieval({ NODE_ENV: "production" }).retrieveCitationsForFinding({
      organizationId: ORG,
      reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      findingCategory: "REGULATORY_COMPLIANCE",
      findingTitle: "Cybersecurity incident and threat management claim needs review",
      findingReason: "incident response monitoring escalation reporting controls",
      matchedText:
        "Security events are reviewed manually once a month, and incident reporting may be delayed until after business impact is confirmed.",
    });

    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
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
