// End-to-end gold scenario (build plan Step 8): a real ReviewRequest is
// analyzed, a rule fires a finding, and the SEMANTIC attach path retrieves the
// matching article, persists it as a citation, and exposes the article's exact
// verbatim text (the hover surface). Proves the real-flow wiring — reviews
// service -> analyze -> makeSemanticAttachCitations -> makeSemanticRetrieval —
// deterministically, with no DB and no fastembed (lexical embedder stands in).

import { describe, it, expect, beforeEach } from "vitest";
import { makeReviewsService } from "../service";
import { InMemoryAuditLogger } from "@/lib/audit/log";
import type { SessionUser } from "@/lib/auth/session";
import { riskRulesService } from "@/features/risk-rules/service";
import { makeSemanticAttachCitations } from "@/features/citations/semanticAttachmentService";
import {
  makeSemanticRetrieval,
  type RetrievalEdge,
  type RetrievalUnit,
  type SemanticRetrievalRepository,
} from "@/features/sources/semanticRetrieval";
import { lexicalEmbedder, embedLexical } from "@/lib/sources/lexicalEmbedder";
import {
  FakeCitationsRepository,
  FakeClaimsRepository,
  FakeFindingsRepository,
  FakeReviewsRepository,
} from "@/tests/helpers/fakes";

const ORG = "org_gold";
const baseUser: SessionUser = {
  id: "u_1",
  email: "u@e.com",
  organizationId: ORG,
  role: "CONTRIBUTOR",
};

// ---- a tiny APPROVED+ACTIVE+in-org corpus, lexically embedded ---------------
// The misleading-advertising article shares the distinctive words a compliance
// claim uses ("compliant", "compliance", "claim", "service"); the distractors
// do not, so it wins the cosine ranking deterministically.
const MISLEADING_TEXT =
  "Advertising and marketing must not be misleading. A claim that a service is fully compliant, or any absolute compliance claim, requires substantiation before publication.";

function makeUnit(
  id: string,
  unitLabel: string,
  title: string,
  text: string,
  extra: Partial<RetrievalUnit> = {},
): RetrievalUnit {
  return {
    id,
    unitKey: id,
    unitLabel,
    title,
    text,
    legalWeight: "BINDING",
    topicTags: [],
    isGlobalContext: false,
    sourceName: "Saudi E-Commerce Law",
    embedding: embedLexical(`${title} ${text}`),
    ...extra,
  };
}

class GoldCorpusRepo implements SemanticRetrievalRepository {
  units: RetrievalUnit[] = [
    makeUnit(
      "ECL_ART_11",
      "Article 11",
      "Misleading advertising",
      MISLEADING_TEXT,
    ),
    makeUnit(
      "ECL_ART_13",
      "Article 13",
      "Delivery commitments",
      "The service provider must deliver goods within the agreed timeframe for every customer order.",
    ),
    makeUnit(
      "PDPL_ART_5",
      "Article 5",
      "Consent",
      "Consent is required before collecting or processing personal data of a data subject.",
    ),
  ];
  edges: Array<{ fromId: string } & RetrievalEdge> = [];

  async listCandidateUnitsInOrg() {
    return this.units;
  }
  async listOutgoingDependencies(fromId: string) {
    return this.edges.filter((e) => e.fromId === fromId);
  }
  async findCandidateUnitByIdInOrg(unitId: string) {
    return this.units.find((u) => u.id === unitId) ?? null;
  }
}

function build() {
  const repo = new GoldCorpusRepo();
  const citations = new FakeCitationsRepository();
  const retrieval = makeSemanticRetrieval({ embedder: lexicalEmbedder, repo });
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
    // Source Retrieval v2 — the exact production seam, with a lexical embedder
    // instead of fastembed (no floor: lexical scores aren't BGE-calibrated).
    attachCitations: makeSemanticAttachCitations({ citations, retrieval, k: 5 }),
  });

  return { svc, reviews, citations, findings, repo, retrieval };
}

describe("gold scenario: ad → flag → semantic citation → verbatim hover text", () => {
  let ctx: ReturnType<typeof build>;
  beforeEach(() => {
    ctx = build();
  });

  it("a flagged compliance claim cites the misleading-advertising article", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is 100% compliant.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);

    const finding = ctx.findings.records.find(
      (f) => f.category === "MISLEADING_CLAIM",
    );
    expect(finding).toBeDefined();

    const cited = ctx.citations.records.filter(
      (c) => c.findingId === finding!.id,
    );
    // The misleading-advertising article is persisted as a citation...
    expect(cited.map((c) => c.sourceUnitId)).toContain("ECL_ART_11");
    // ...and unrelated articles (consent) are NOT.
    expect(cited.map((c) => c.sourceUnitId)).not.toContain("PDPL_ART_5");
  });

  it("exact-text invariant: the cited unit carries the verbatim regulation wording for the hover", async () => {
    // The bundle the attach path persisted from — its top primary is the same
    // unit that was cited, and its text is the stored wording unchanged (no LLM
    // rewriting at retrieval). This is what the review-detail hover renders.
    const bundle = await ctx.retrieval.retrieveBundle({
      organizationId: ORG,
      text: "Our service is 100% compliant.",
    });
    const top = bundle.primary[0];
    expect(top.unitId).toBe("ECL_ART_11");
    expect(top.text).toBe(MISLEADING_TEXT); // verbatim, byte-for-byte
    // The citation badge surface: "Saudi E-Commerce Law — Article 11".
    expect(top.sourceName).toBe("Saudi E-Commerce Law");
    expect(top.unitLabel).toBe("Article 11");
  });

  it("the persisted citation id resolves to the verbatim-text unit (badge + hover are consistent)", async () => {
    const r = await ctx.svc.createReviewRequest(baseUser, {
      title: "x",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "Our service is 100% compliant.",
    });
    await ctx.svc.analyzeReviewForUser(baseUser, r.id);

    const finding = ctx.findings.records.find(
      (f) => f.category === "MISLEADING_CLAIM",
    )!;
    const citation = ctx.citations.records.find(
      (c) => c.findingId === finding.id && c.sourceUnitId === "ECL_ART_11",
    )!;
    const resolved = ctx.repo.units.find((u) => u.id === citation.sourceUnitId)!;
    expect(resolved.text).toBe(MISLEADING_TEXT);
    expect(resolved.unitLabel).toBe("Article 11");
  });
});
