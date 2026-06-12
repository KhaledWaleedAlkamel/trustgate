import { describe, expect, it } from "vitest";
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

const ORG = "org_pilot_scenarios";
const baseUser: SessionUser = {
  id: "u_pilot",
  email: "pilot@example.com",
  organizationId: ORG,
  role: "CONTRIBUTOR",
};

async function buildPilotHarness() {
  const sourcesRepo = new FakeSourcesRepository();
  await seedECommerceLaw({ sources: sourcesRepo }, ORG);
  await seedPdplDemoSourceUnits({ sources: sourcesRepo }, ORG);
  await seedNcaEccDemoSourceUnits({ sources: sourcesRepo }, ORG);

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

  return { svc, citations, sourcesRepo };
}

async function analyzeScenario(inputText: string) {
  const ctx = await buildPilotHarness();
  const review = await ctx.svc.createReviewRequest(baseUser, {
    title: "Pilot scenario",
    mode: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW",
    inputText,
  });
  const result = await ctx.svc.analyzeReviewForUser(baseUser, review.id);
  return { ...ctx, result };
}

function citationKeysForFinding(
  ctx: Awaited<ReturnType<typeof analyzeScenario>>,
  findingId: string,
): string[] {
  return ctx.citations.records
    .filter((c) => c.findingId === findingId)
    .map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
}

function expectScenarioFinding(
  ctx: Awaited<ReturnType<typeof analyzeScenario>>,
  titleIncludes: string,
  sentence: string,
) {
  const finding = ctx.result.findings.find((f) =>
    f.title.toLowerCase().includes(titleIncludes.toLowerCase()),
  );
  expect(finding, `Expected finding title including: ${titleIncludes}`).toBeDefined();
  expect(finding?.evidence?.toLowerCase()).toContain(sentence.toLowerCase());
  expect(ctx.result.review.finalDecision).toBeNull();

  for (const f of ctx.result.findings) {
    const advisoryText = `${f.title} ${f.explanation}`.toLowerCase();
    expect(advisoryText).not.toContain("legal advice");
    expect(advisoryText).not.toContain("compliance certification");
    expect(advisoryText).not.toContain("auto-approval");
  }

  return finding!;
}

describe("curated pilot review scenarios", () => {
  it("routes PDPL purpose-change wording to Article 10", async () => {
    const sentence =
      "We may use customer personal data collected during account setup for future marketing, analytics, partner recommendations, service improvement, and new product features.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "Personal data purpose change needs review",
      "customer personal data collected during account setup",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(citationKeys[0]).toBe("PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION");
    expect(ctx.result.findings.map((f) => f.title)).not.toContain(
      "Personal data referenced",
    );
  });

  it("routes PDPL notice-at-collection wording with location data to Article 13", async () => {
    const sentence =
      "We collect customer phone numbers, delivery locations, and usage history to improve our service.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "Personal data collection notice may be incomplete",
      "collect customer phone numbers, delivery locations, and usage history",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(finding.severity).toBe("RED");
    expect(finding.escalationRequired).toBe(true);
    expect(citationKeys[0]).toBe("PDPL_ARTICLE_13_NOTICE_AT_COLLECTION");
    expect(citationKeys).not.toContain("PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION");
  });

  it("routes PDPL breach-notification wording to Article 20", async () => {
    const sentence =
      "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "Personal data breach notification needs review",
      "customer personal data is exposed during a security incident",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(finding.severity).toBe("RED");
    expect(citationKeys[0]).toBe("PDPL_ARTICLE_20_BREACH_NOTIFICATION");
    expect(citationKeys).not.toContain("PDPL_ARTICLE_19_SECURITY_SAFEGUARDS");
  });

  it("routes NCA access-control wording to ECC 2.2", async () => {
    const sentence =
      "We are fully compliant with NCA access requirements because we use MFA, least privilege, and quarterly access reviews for privileged accounts.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "NCA cybersecurity compliance claim needs evidence",
      "fully compliant with nca access requirements",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(citationKeys[0]).toBe("NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT");
    expect(citationKeys).not.toContain("NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT");
  });

  it("routes NCA incident and threat management wording to ECC 2.13", async () => {
    const sentence =
      "All cybersecurity incidents will be handled informally by the IT team, and escalation is optional unless management decides otherwise.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "Cybersecurity incident and threat management claim needs review",
      "cybersecurity incidents will be handled informally",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(finding.severity).toBe("RED");
    expect(citationKeys[0]).toBe("NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT");
    expect(citationKeys).not.toContain("PDPL_ARTICLE_20_BREACH_NOTIFICATION");
  });

  it("routes NCA third-party cybersecurity wording to ECC 4.1", async () => {
    const sentence =
      "All third-party vendors must meet our cybersecurity requirements before connecting to internal systems.";
    const ctx = await analyzeScenario(sentence);
    const finding = expectScenarioFinding(
      ctx,
      "NCA cybersecurity compliance claim needs evidence",
      "third-party vendors must meet our cybersecurity requirements",
    );
    const citationKeys = citationKeysForFinding(ctx, finding.id);

    expect(citationKeys[0]).toBe("NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY");
    expect(citationKeys).not.toContain("NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT");
  });
});
