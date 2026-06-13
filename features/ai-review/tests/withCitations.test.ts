import { describe, it, expect, beforeEach } from "vitest";
import { makeAIReviewService } from "../service";
import type { AIProvider, AIProviderInput, AIProviderResult } from "../types";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import { makeCitationRetrievalService } from "@/features/sources/citationRetrieval";
import { seedECommerceLaw } from "@/features/sources/seed/ecommerceLaw";
import { makeAttachCitations } from "@/features/citations/attachmentService";
import {
  FakeCitationsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakePromptRunsRepository,
  FakeRecommendationsRepository,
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

function aiOutput(category: string, title: string) {
  return {
    executiveSummary: "ok",
    claims: [],
    findings: [
      {
        category,
        severity: "YELLOW",
        title,
        explanation: "AI-generated finding for citation test.",
        escalationRequired: false,
      },
    ],
    recommendations: [],
    questionsForReviewer: [],
    boundaryNotice:
      "This output is advisory and requires human review before publication.",
  };
}

class FakeProvider implements AIProvider {
  constructor(private result: unknown) {}
  async run(input: AIProviderInput): Promise<AIProviderResult> {
    return {
      output: this.result,
      provider: "mock",
      model: "mock",
      promptVersion: "p1",
      tokenInput: input.inputText.length,
      tokenOutput: 100,
    };
  }
}

async function buildAI(provider: AIProvider) {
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
  const recommendations = new FakeRecommendationsRepository();
  const promptRuns = new FakePromptRunsRepository();
  const audit = new InMemoryAuditLogger();

  const svc = makeAIReviewService({
    reviews,
    audit,
    claims,
    findings,
    recommendations,
    promptRuns,
    provider,
    citationRetrieval: retrieval,
    attachCitations,
  });

  return { svc, reviews, citations, findings, promptRuns, sourcesRepo };
}

describe("AI review auto-attaches citations from ECL", () => {
  it("AI MISLEADING_CLAIM finding gets ECL Articles 10, 11, 12, 18", async () => {
    const ctx = await buildAI(new FakeProvider(aiOutput("MISLEADING_CLAIM", "AI: Superlative")));
    const r = await ctx.reviews.create({
      organizationId: ORG,
      createdById: baseUser.id,
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "any text",
      status: "READY_FOR_REVIEW",
    });
    await ctx.svc.runAIReviewForUser(baseUser, r.id);
    const aiFinding = ctx.findings.records.find((f) => f.title === "AI: Superlative");
    expect(aiFinding).toBeDefined();
    const cits = ctx.citations.records.filter((c) => c.findingId === aiFinding!.id);
    const keys = cits.map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(keys).toEqual(
      expect.arrayContaining(["ECL_ARTICLE_10", "ECL_ARTICLE_11", "ECL_ARTICLE_12", "ECL_ARTICLE_18"]),
    );
  });

  it("AI PRIVACY_CONFIDENTIALITY finding persists only primary Article 5 (Article 1 is required-context, not persisted)", async () => {
    const ctx = await buildAI(
      new FakeProvider(aiOutput("PRIVACY_CONFIDENTIALITY", "AI: Personal data")),
    );
    const r = await ctx.reviews.create({
      organizationId: ORG,
      createdById: baseUser.id,
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "any text",
      status: "READY_FOR_REVIEW",
    });
    await ctx.svc.runAIReviewForUser(baseUser, r.id);
    const aiFinding = ctx.findings.records.find((f) => f.title === "AI: Personal data");
    expect(aiFinding).toBeDefined();
    const cits = ctx.citations.records.filter((c) => c.findingId === aiFinding!.id);
    const keys = cits.map((c) => ctx.sourcesRepo.units.find((u) => u.id === c.sourceUnitId)!.unitKey);
    expect(keys).toEqual(expect.arrayContaining(["ECL_ARTICLE_5"]));
    expect(keys).not.toContain("ECL_ARTICLE_1");
  });

  it("AI review still creates exactly one PromptRun even when citations are attached", async () => {
    const ctx = await buildAI(new FakeProvider(aiOutput("MISLEADING_CLAIM", "AI: x")));
    const r = await ctx.reviews.create({
      organizationId: ORG,
      createdById: baseUser.id,
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "any text",
      status: "READY_FOR_REVIEW",
    });
    await ctx.svc.runAIReviewForUser(baseUser, r.id);
    expect(ctx.promptRuns.records).toHaveLength(1);
  });
});
