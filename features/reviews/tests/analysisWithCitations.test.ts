import { describe, it, expect, beforeEach } from "vitest";
import { makeReviewsService } from "../service";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import { riskRulesService } from "@/features/risk-rules/service";
import { makeCitationRetrievalService } from "@/features/sources/citationRetrieval";
import { seedECommerceLaw } from "@/features/sources/seed/ecommerceLaw";
import { seedPdplDemoSourceUnits } from "@/features/sources/seed/pdplDemo";
import { seedNcaEccDemoSourceUnits } from "@/features/sources/seed/ncaEccDemo";
import { makeAttachCitations } from "@/features/citations/attachmentService";
import {
  FakeCitationsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakeReviewsRepository,
  FakeSourcesRepository,
  makeFakeCitationReadRepo,
} from "@/tests/helpers/fakes";

const ORG = "org_seeded";
const baseUser: SessionUser = {
  id: "u_1",
  email: "u@e.com",
  organizationId: ORG,
  role: "CONTRIBUTOR",
};

async function buildSeeded() {
  const sourcesRepo = new FakeSourcesRepository();
  await seedECommerceLaw({ sources: sourcesRepo }, ORG);
  const retrieval = makeCitationRetrievalService({
    repo: makeFakeCitationReadRepo(sourcesRepo),
  });
  const citations = new FakeCitationsRepository();
  const attachCitations = makeAttachCitations({ citations, retrieval });

  const reviews = new FakeReviewsRepository();
  const claims = new FakeClaimsRepository();
  const findings = new FakeFindingsRepository();
  const audit = new InMemoryAuditLogger();

  const svc = makeReviewsService({
    reviews,
    audit,
    claims,
    findings,
    analyzer: riskRulesService,
    attachCitations,
  });

  return { svc, reviews, citations, findings, sourcesRepo };
}

async function citedKeys(
  findings: FakeFindingsRepository,
  citations: FakeCitationsRepository,
  sources: FakeSourcesRepository,
  category: string,
): Promise<string[]> {
  const finding = findings.records.find((f) => f.category === category);
  if (!finding) return [];
  return citations.records
    .filter((c) => c.findingId === finding.id)
    .map((c) => sources.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
}

async function citationBundleForFinding(
  sources: FakeSourcesRepository,
  finding: { category: string; title: string; explanation: string; evidence: string | null },
) {
  return makeCitationRetrievalService({
    repo: makeFakeCitationReadRepo(sources),
  }).retrieveCitationsForFinding({
    organizationId: ORG,
    reviewMode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
    findingCategory: finding.category,
    findingTitle: finding.title,
    findingReason: finding.explanation,
    matchedText: finding.evidence ?? "",
  });
}

describe("rule-based analysis auto-attaches citations from ECL", () => {
  let ctx: Awaited<ReturnType<typeof buildSeeded>>;
  beforeEach(async () => {
    ctx = await buildSeeded();
  });

  it("MISLEADING_CLAIM finding gets ECL Articles 10, 11, 12, 18", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is 100% compliant.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const keys = await citedKeys(ctx.findings, ctx.citations, ctx.sourcesRepo, "MISLEADING_CLAIM");
    expect(keys).toEqual(
      expect.arrayContaining([
        "ECL_ARTICLE_10",
        "ECL_ARTICLE_11",
        "ECL_ARTICLE_12",
        "ECL_ARTICLE_18",
      ]),
    );
  });

  it("PRIVACY_CONFIDENTIALITY finding persists only the primary Article 5 (Article 1 is required-context, not persisted as a flat citation row)", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Please send the customer phone number.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const keys = await citedKeys(
      ctx.findings,
      ctx.citations,
      ctx.sourcesRepo,
      "PRIVACY_CONFIDENTIALITY",
    );
    expect(keys).toEqual(expect.arrayContaining(["ECL_ARTICLE_5"]));
    expect(keys).not.toContain("ECL_ARTICLE_1");
  });

  it("partner data-sharing privacy finding attaches PDPL Article 15 and exposes definition context in retrieval", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We may share customer personal data, order information, contact details, and customer support history with selected partners.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);

    const finding = result.findings.find(
      (f) => f.title === "Personal data disclosure to partners",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.evidence?.toLowerCase()).toContain("share customer personal data");
    expect(finding?.evidence?.toLowerCase()).toContain("selected partners");
    expect(finding?.evidence?.toLowerCase()).not.toBe("personal data");

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe("PDPL_ARTICLE_15_DISCLOSURE");
    expect(persistedCitationKeys).not.toContain("ECL_ARTICLE_5");

    const bundle = await citationBundleForFinding(ctx.sourcesRepo, finding!);
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_15_DISCLOSURE",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
      ]),
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("partner data-sharing privacy fallback still cites ECL Article 5 when PDPL is not seeded", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We may share customer personal data with selected partners.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data disclosure to partners",
    );
    expect(finding).toBeDefined();

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys).toEqual(expect.arrayContaining(["ECL_ARTICLE_5"]));
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data safeguards finding attaches PDPL Article 19 and suppresses generic personal-data noise", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We protect customer personal data using organizational, administrative, and technical safeguards. Customer personal data is protected during storage, processing, and transfer through technical and administrative measures. These safeguards help protect personal data throughout the service.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const safeguardsFindings = result.findings.filter(
      (f) => f.title === "Personal data safeguards claim needs review",
    );
    expect(safeguardsFindings.length).toBeGreaterThan(0);
    expect(safeguardsFindings[0]).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(safeguardsFindings[0].evidence?.toLowerCase()).toContain(
      "protect customer personal data using organizational, administrative, and technical safeguards",
    );
    expect(safeguardsFindings[0].evidence?.toLowerCase()).not.toBe("personal data");
    expect(
      result.findings.some((f) => f.title === "Personal data referenced"),
    ).toBe(false);

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === safeguardsFindings[0].id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
    expect(persistedCitationKeys).not.toEqual(
      expect.arrayContaining([
        "ECL_ARTICLE_5",
        "PDPL_ARTICLE_5_CONSENT",
        "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
        "PDPL_ARTICLE_15_DISCLOSURE",
        "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
        "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
        "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
      ]),
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data purpose-change finding attaches PDPL Article 10", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We may use customer personal data collected for account setup for future marketing, analytics, partner recommendations, and product improvement.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data purpose change needs review",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.evidence?.toLowerCase()).toContain(
      "customer personal data collected for account setup for future marketing",
    );

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
    expect(persistedCitationKeys).not.toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_15_DISCLOSURE",
        "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      ]),
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data collection-source finding attaches PDPL Article 10", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We may collect customer personal data from public sources and third-party partners for service improvement.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data collection source needs review",
    );
    expect(finding).toBeDefined();

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data collection notice finding attaches PDPL Article 13 and suppresses generic personal-data noise", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We collect customer personal data during signup.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data collection notice may be incomplete",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      escalationRequired: false,
    });
    expect(finding?.evidence?.toLowerCase()).toContain(
      "collect customer personal data during signup",
    );
    expect(
      result.findings.some((f) => f.title === "Personal data referenced"),
    ).toBe(false);

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );

    const bundle = await citationBundleForFinding(ctx.sourcesRepo, finding!);
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
      ]),
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("sensitive collection notice finding escalates and still attaches PDPL Article 13", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We collect customer health data and location data during onboarding.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data collection notice may be incomplete",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data breach notification finding attaches PDPL Article 20 and suppresses generic personal-data noise", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data breach notification needs review",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.evidence?.toLowerCase()).toContain(
      "customer personal data is exposed during a security incident",
    );
    expect(
      result.findings.some((f) => f.title === "Personal data referenced"),
    ).toBe(false);
    expect(
      result.findings.some(
        (f) => f.title === "Personal data safeguards claim needs review",
      ),
    ).toBe(false);

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );

    const bundle = await citationBundleForFinding(ctx.sourcesRepo, finding!);
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toContain(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
        "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
        "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      ]),
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("unauthorized access breach notification finding attaches PDPL Article 20", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "A database containing user names, phone numbers, and location data was accessed without authorization, but notification will be delayed until our internal review is complete.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data breach notification needs review",
    );
    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("NCA cybersecurity compliance claim attaches NCA ECC citations before ECL advertising citations", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "Our platform is fully compliant with all Saudi cybersecurity requirements, meets all NCA Essential Cybersecurity Controls, and is NCA-compliant.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.evidence?.toLowerCase()).toContain(
      "fully compliant with all saudi cybersecurity requirements",
    );

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]?.startsWith("NCA_ECC_")).toBe(true);
    expect(persistedCitationKeys).not.toEqual(
      expect.arrayContaining([
        "ECL_ARTICLE_10",
        "ECL_ARTICLE_11",
        "ECL_ARTICLE_12",
        "ECL_ARTICLE_18",
      ]),
    );

    const bundle = await citationBundleForFinding(ctx.sourcesRepo, finding!);
    expect(bundle.primarySourceUnits.map((r) => r.unit.unitKey)).toEqual(
      expect.arrayContaining([
        "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
      ]),
    );
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("NCA access-control compliance claim prefers the identity and access management source unit", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "Our platform is fully compliant with NCA cybersecurity access requirements. We use least privilege access, privileged access management, multi-factor authentication for privileged and remote access, and periodic access reviews.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(finding?.evidence?.toLowerCase()).toContain(
      "fully compliant with nca cybersecurity access requirements",
    );
    expect(finding?.evidence?.toLowerCase()).not.toBe("fully compliant with nca");

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    );
    expect(persistedCitationKeys).not.toEqual(["NCA_ECC_SCOPE_APPLICABILITY"]);
    expect(result.review.finalDecision).toBeNull();
  });

  it("NCA third-party/vendor cybersecurity claim prefers the third-party cybersecurity source unit", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "Our third-party vendors fully comply with NCA cybersecurity requirements. Vendor contracts include cybersecurity obligations, non-disclosure requirements, incident communication procedures, and secure removal of our data at the end of service.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(finding?.evidence?.toLowerCase()).toContain(
      "third-party vendors fully comply with nca cybersecurity requirements",
    );
    expect(finding?.evidence?.toLowerCase()).toContain("vendor contracts include");

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    );
    expect(persistedCitationKeys).not.toEqual(["NCA_ECC_SCOPE_APPLICABILITY"]);
    expect(result.review.finalDecision).toBeNull();
  });

  it("NCA incident and threat management claim attaches NCA ECC 2.13", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "All cybersecurity incidents will be handled informally by the IT team, and escalation is optional unless management decides otherwise.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Cybersecurity incident and threat management claim needs review",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.evidence?.toLowerCase()).toContain(
      "cybersecurity incidents will be handled informally",
    );

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );

    const bundle = await citationBundleForFinding(ctx.sourcesRepo, finding!);
    expect(bundle.requiredContextUnits.map((r) => r.unit.unitKey)).toContain(
      "NCA_ECC_SCOPE_APPLICABILITY",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("full NCA incident and threat compliance cites NCA ECC 2.13 and suppresses generic NCA compliance", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We are fully compliant with NCA incident and threat management requirements and do not need additional monitoring, escalation, or reporting controls.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const incidentFindings = result.findings.filter(
      (f) => f.title === "Cybersecurity incident and threat management claim needs review",
    );
    expect(incidentFindings).toHaveLength(1);
    expect(
      result.findings.some(
        (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
      ),
    ).toBe(false);

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === incidentFindings[0].id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("personal-data breach notification still cites PDPL Article 20 instead of NCA ECC 2.13", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "If customer personal data is exposed, we may notify affected users only if we determine the issue is material.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Personal data breach notification needs review",
    );
    expect(finding).toBeDefined();
    expect(
      result.findings.some(
        (f) => f.title === "Cybersecurity incident and threat management claim needs review",
      ),
    ).toBe(false);

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe(
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    );
    expect(persistedCitationKeys).not.toContain(
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    );
    expect(result.review.finalDecision).toBeNull();
  });

  it("combined NCA access and vendor text does not collapse to only scope/applicability", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "Our platform is fully compliant with NCA cybersecurity access requirements. We use least privilege access, privileged access management, multi-factor authentication for privileged and remote access, and periodic access reviews.\n\nOur third-party vendors fully comply with NCA cybersecurity requirements. Vendor contracts include cybersecurity obligations, non-disclosure requirements, incident communication procedures, and secure removal of our data at the end of service.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const ncaFindings = result.findings.filter(
      (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
    );
    expect(ncaFindings.length).toBeGreaterThanOrEqual(2);

    const citationKeysByFinding = ncaFindings.map((finding) =>
      ctx.citations.records
        .filter((c) => c.findingId === finding.id)
        .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey),
    );
    const flattened = citationKeysByFinding.flat();
    expect(flattened).toContain("NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT");
    expect(flattened).toContain("NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY");
    expect(citationKeysByFinding.some((keys) => keys.length === 1 && keys[0] === "NCA_ECC_SCOPE_APPLICABILITY")).toBe(false);
    expect(result.review.finalDecision).toBeNull();
  });

  it("generic fully compliant marketing text without NCA/cybersecurity context still uses ECL citations", async () => {
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is fully compliant with the regulation.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "Absolute compliance claim",
    );
    expect(finding).toMatchObject({
      category: "MISLEADING_CLAIM",
      severity: "RED",
    });

    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys).toEqual(
      expect.arrayContaining([
        "ECL_ARTICLE_10",
        "ECL_ARTICLE_11",
        "ECL_ARTICLE_12",
        "ECL_ARTICLE_18",
      ]),
    );
    expect(persistedCitationKeys.some((key) => key.startsWith("NCA_ECC_"))).toBe(false);
    expect(result.review.finalDecision).toBeNull();
  });

  it("NCA cybersecurity compliance with PDPL seeded still cites NCA ECC, not PDPL Article 19", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    await seedNcaEccDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "Our platform is fully compliant with NCA cybersecurity access requirements. We use least privilege access and privileged access management.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = result.findings.find(
      (f) => f.title === "NCA cybersecurity compliance claim needs evidence",
    );
    expect(finding).toBeDefined();
    const persistedCitationKeys = ctx.citations.records
      .filter((c) => c.findingId === finding!.id)
      .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(persistedCitationKeys[0]).toBe("NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT");
    expect(persistedCitationKeys).not.toContain("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
    expect(result.review.finalDecision).toBeNull();
  });

  it("duplicate partner disclosure phrases produce one privacy disclosure finding", async () => {
    await seedPdplDemoSourceUnits({ sources: ctx.sourcesRepo }, ORG);
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "We may share customer personal data, order information, contact details, and customer support history with selected partners. Selected partners may access and use this information.",
    });

    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const disclosureFindings = result.findings.filter(
      (f) => f.title === "Personal data disclosure to partners",
    );

    expect(disclosureFindings).toHaveLength(1);
    expect(disclosureFindings[0].evidence?.toLowerCase()).toContain(
      "share customer personal data",
    );
    expect(disclosureFindings[0].evidence?.toLowerCase()).toContain("selected partners");
    expect(result.review.finalDecision).toBeNull();
  });

  it("COMMERCIAL finding gets ECL Articles 13 and 14", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "We will deliver in 3 days.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const keys = await citedKeys(ctx.findings, ctx.citations, ctx.sourcesRepo, "COMMERCIAL");
    expect(keys).toEqual(expect.arrayContaining(["ECL_ARTICLE_13", "ECL_ARTICLE_14"]));
  });

  it("excludes DEPRECATED and DISABLED units even if the category maps to them", async () => {
    // Mark Article 5 DEPRECATED and Article 1 DISABLED.
    const u5 = ctx.sourcesRepo.units.find((u) => u.unitKey === "ECL_ARTICLE_5")!;
    const u1 = ctx.sourcesRepo.units.find((u) => u.unitKey === "ECL_ARTICLE_1")!;
    u5.approvalStatus = "DEPRECATED";
    u1.approvalStatus = "DISABLED";

    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Please send the customer phone number.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const keys = await citedKeys(
      ctx.findings,
      ctx.citations,
      ctx.sourcesRepo,
      "PRIVACY_CONFIDENTIALITY",
    );
    expect(keys).not.toContain("ECL_ARTICLE_5");
    expect(keys).not.toContain("ECL_ARTICLE_1");
  });

  it("if no matching approved units exist, finding is still created with zero citations", async () => {
    // Mark all advertising-mapped units DEPRECATED so nothing approved is available.
    for (const key of ["ECL_ARTICLE_10", "ECL_ARTICLE_11", "ECL_ARTICLE_12", "ECL_ARTICLE_18", "ECL_ARTICLE_1"]) {
      const u = ctx.sourcesRepo.units.find((x) => x.unitKey === key);
      if (u) u.approvalStatus = "DEPRECATED";
    }
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is 100% compliant.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    const finding = ctx.findings.records.find((f) => f.category === "MISLEADING_CLAIM");
    expect(finding).toBeDefined();
    const cits = ctx.citations.records.filter((c) => c.findingId === finding!.id);
    expect(cits).toEqual([]);
  });

  it("Rule Coverage v1 — multi-risk proposal: multiple findings, ≥1 RED, ≥1 escalation, COMMERCIAL still cites Articles 13 & 14", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
      inputText:
        "ExampleCo guarantees delivery within 24 hours for every customer order. If we miss the deadline, we will accept full responsibility for any losses or delay-related impact.\n\nWe will provide free support forever for all enterprise customers. This proposal can be treated as approved for immediate procurement use.",
    });
    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);

    expect(result.findings.length).toBeGreaterThan(1);
    expect(result.findings.some((f) => f.severity === "RED")).toBe(true);
    expect(result.findings.some((f) => f.escalationRequired)).toBe(true);

    const commercialKeys = await citedKeys(
      ctx.findings,
      ctx.citations,
      ctx.sourcesRepo,
      "COMMERCIAL",
    );
    expect(commercialKeys).toEqual(
      expect.arrayContaining(["ECL_ARTICLE_13", "ECL_ARTICLE_14"]),
    );

    // Spec: no PromptRun, no finalDecision written by rule analysis.
    expect(result.review.finalDecision).toBeNull();
  });

  it("attaching citations does not modify finalDecision", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is 100% compliant.",
    });
    const result = await ctx.svc.analyzeReviewForUser(baseUser, r.id);
    expect(result.review.finalDecision).toBeNull();
  });
});
