import { describe, it, expect } from "vitest";
import type { CitationsRepository } from "../repository";
import type { CitationRecord, CreateCitationInput } from "../types";
import {
  makeSemanticRetrieval,
  type RetrievalBundle,
  type RetrievalEdge,
  type RetrievalUnit,
  type RetrievedUnit,
  type SemanticRetrievalInput,
  type SemanticRetrievalRepository,
  type SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";
import type { Embedder } from "@/lib/sources/embedding";
import { lexicalEmbedder, embedLexical } from "@/lib/sources/lexicalEmbedder";
import {
  makeSemanticAttachCitations,
  attachSemanticCitationsForFinding,
} from "../semanticAttachmentService";
import type { FindingForAttachment } from "../attachmentService";

// ---- fakes ---------------------------------------------------------------

function retrieved(
  partial: Partial<RetrievedUnit> & { unitId: string; role: RetrievedUnit["role"] },
): RetrievedUnit {
  return {
    score: 0.7,
    unitKey: partial.unitId,
    unitLabel: partial.unitId,
    title: partial.unitId,
    text: "verbatim text",
    sourceName: "Personal Data Protection Law",
    legalWeight: "BINDING",
    isGlobalContext: false,
    ...partial,
  };
}

class FakeCitationsRepo implements CitationsRepository {
  created: CreateCitationInput[] = [];
  async createForFinding(input: CreateCitationInput): Promise<CitationRecord> {
    this.created.push(input);
    return {
      id: `cite-${this.created.length}`,
      findingId: input.findingId,
      sourceUnitId: input.sourceUnitId,
      quote: input.quote ?? null,
      relevanceNote: input.relevanceNote ?? null,
      createdAt: new Date(0),
    };
  }
  async listByFinding(): Promise<CitationRecord[]> {
    return [];
  }
}

function fakeRetrieval(
  bundle: RetrievalBundle,
  capture?: (input: SemanticRetrievalInput) => void,
): SemanticRetrievalService {
  return {
    async retrieveBundle(input) {
      capture?.(input);
      return bundle;
    },
  };
}

const FINDING: FindingForAttachment = {
  id: "finding-1",
  category: "PERSONAL_DATA",
  organizationId: "org-a",
  reviewMode: "PUBLIC_CLAIMS_REVIEW",
  title: "Marketing without consent",
  reason: "The ad collects emails for marketing.",
  matchedText: "We will email you our latest offers",
};

const ADVERT_BUNDLE: RetrievalBundle = {
  primary: [
    retrieved({ unitId: "u25", role: "PRIMARY" }),
    retrieved({ unitId: "u26", role: "PRIMARY" }),
  ],
  context: [retrieved({ unitId: "u1", role: "CONTEXT", isGlobalContext: true })],
  related: [retrieved({ unitId: "u5", role: "RELATED" })],
};

// ---- tests ---------------------------------------------------------------

describe("semantic citation attachment", () => {
  it("persists the bundle's primary units as citations for the finding", async () => {
    const citations = new FakeCitationsRepo();
    const count = await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(ADVERT_BUNDLE) },
      FINDING,
    );
    expect(count).toBe(2);
    expect(citations.created).toEqual([
      { findingId: "finding-1", sourceUnitId: "u25" },
      { findingId: "finding-1", sourceUnitId: "u26" },
    ]);
  });

  it("does not persist context or related units (primary-only, like v1)", async () => {
    const citations = new FakeCitationsRepo();
    await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(ADVERT_BUNDLE) },
      FINDING,
    );
    const persistedIds = citations.created.map((c) => c.sourceUnitId);
    expect(persistedIds).not.toContain("u1"); // context (global definitions)
    expect(persistedIds).not.toContain("u5"); // related
  });

  it("uses the flagged sentence (matchedText) as the retrieval query, org-scoped", async () => {
    let seen: SemanticRetrievalInput | undefined;
    const citations = new FakeCitationsRepo();
    await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(ADVERT_BUNDLE, (i) => (seen = i)) },
      FINDING,
    );
    expect(seen?.text).toBe("We will email you our latest offers");
    expect(seen?.organizationId).toBe("org-a");
  });

  it("falls back to title + reason when there is no flagged sentence", async () => {
    let seen: SemanticRetrievalInput | undefined;
    const citations = new FakeCitationsRepo();
    await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(ADVERT_BUNDLE, (i) => (seen = i)) },
      { ...FINDING, matchedText: "" },
    );
    expect(seen?.text).toContain("Marketing without consent");
    expect(seen?.text).toContain("collects emails");
  });

  it("attaches nothing when retrieval returns an empty bundle", async () => {
    const citations = new FakeCitationsRepo();
    const empty: RetrievalBundle = { primary: [], context: [], related: [] };
    const count = await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(empty) },
      FINDING,
    );
    expect(count).toBe(0);
    expect(citations.created).toHaveLength(0);
  });

  it("forwards the finding category as topic boosts (hybrid semantic + deterministic)", async () => {
    let seen: SemanticRetrievalInput | undefined;
    const citations = new FakeCitationsRepo();
    await attachSemanticCitationsForFinding(
      { citations, retrieval: fakeRetrieval(ADVERT_BUNDLE, (i) => (seen = i)) },
      { ...FINDING, category: "MISLEADING_CLAIM" },
    );
    // MISLEADING_CLAIM should nudge the misleading-advertising articles up.
    expect(seen?.boostTopics).toContain("misleading-claims");
    expect(seen?.boostTopics).toContain("advertising");
  });

  it("forwards k and minScore tuning to the retrieval engine", async () => {
    let seen: SemanticRetrievalInput | undefined;
    const citations = new FakeCitationsRepo();
    await attachSemanticCitationsForFinding(
      {
        citations,
        retrieval: fakeRetrieval(ADVERT_BUNDLE, (i) => (seen = i)),
        k: 8,
        minScore: 0.62,
      },
      FINDING,
    );
    expect(seen?.k).toBe(8);
    expect(seen?.minScore).toBe(0.62);
  });

  it("makeSemanticAttachCitations returns a drop-in AttachCitations function", async () => {
    const citations = new FakeCitationsRepo();
    const attach = makeSemanticAttachCitations({
      citations,
      retrieval: fakeRetrieval(ADVERT_BUNDLE),
    });
    const count = await attach(FINDING);
    expect(count).toBe(2);
  });
});

// ---- the relevance floor must NOT starve a fired rule finding --------------
// A rule firing already established that there is a concern; gating its
// supporting citations by the demo's recall floor (which answers "is there ANY
// violation here?") can leave a real finding with ZERO cited articles — a
// regression vs the v1 engine, which always returned the category's articles.
// Real engine + a deterministic stub embedder so the floor math is exact.

const stubEmbedder: Embedder = {
  model: "stub",
  dimensions: 2,
  async embed() {
    return [1, 0]; // fixed query direction
  },
};

// One BINDING breach-notification unit. cosine([1,0],[1,2]) = 1/√5 ≈ 0.447.
// With a PRIVACY finding the hybrid boost adds +0.1 (breach-notification is a
// privacy topic) and the BINDING prior +0.05 → total ≈ 0.597 — still UNDER the
// 0.62 demo floor. So even with the boost, the demo floor would starve it.
class WeakMatchRepo implements SemanticRetrievalRepository {
  private unit: RetrievalUnit = {
    id: "u20",
    unitKey: "PDPL_ART_20",
    unitLabel: "Article 20",
    title: "Breach notification",
    text: "The Controller shall notify the Competent Authority of a personal data breach.",
    legalWeight: "BINDING",
    topicTags: ["breach-notification"],
    isGlobalContext: false,
    embedding: [1, 2],
    sourceName: "Personal Data Protection Law",
  };
  async listCandidateUnitsInOrg(): Promise<RetrievalUnit[]> {
    return [this.unit];
  }
  async listOutgoingDependencies(): Promise<RetrievalEdge[]> {
    return [];
  }
  async findCandidateUnitByIdInOrg(): Promise<RetrievalUnit | null> {
    return this.unit;
  }
}

const BREACH_FINDING: FindingForAttachment = {
  id: "finding-breach",
  category: "PRIVACY_CONFIDENTIALITY",
  organizationId: "org-a",
  reviewMode: "PUBLIC_CLAIMS_REVIEW",
  title: "Breach notification needs review",
  reason: "The announcement describes a data breach.",
  matchedText: "a personal data breach was detected last week",
};

describe("relevance floor must not starve a fired rule finding", () => {
  it("the demo recall floor (0.62) would leave a real finding with ZERO citations", async () => {
    const citations = new FakeCitationsRepo();
    const retrieval = makeSemanticRetrieval({ embedder: stubEmbedder, repo: new WeakMatchRepo() });
    const n = await attachSemanticCitationsForFinding(
      { citations, retrieval, minScore: 0.62 },
      BREACH_FINDING,
    );
    expect(n).toBe(0); // the bug: a flagged finding shown with no supporting article
  });

  it("with no recall floor (the rule-attach config) the finding keeps its citation", async () => {
    const citations = new FakeCitationsRepo();
    const retrieval = makeSemanticRetrieval({ embedder: stubEmbedder, repo: new WeakMatchRepo() });
    const n = await attachSemanticCitationsForFinding(
      { citations, retrieval }, // no minScore — production rule path
      BREACH_FINDING,
    );
    expect(n).toBe(1);
    expect(citations.created[0].sourceUnitId).toBe("u20");
  });
});

// ---- deterministic citation coverage: the right anchor per finding category --
// Replaces the regression guarantee the v1 lexical suite gave: given a finding
// category + representative evidence, the hybrid engine (cosine + category
// boost) cites the correct domain anchor as the top citation. Real engine +
// the deterministic lexical (bag-of-words) embedder, so it is reproducible.

function lexUnit(
  unitKey: string,
  title: string,
  text: string,
  topicTags: string[],
  sourceName: string,
): RetrievalUnit {
  return {
    id: unitKey,
    unitKey,
    unitLabel: unitKey,
    title,
    text,
    legalWeight: "BINDING",
    topicTags,
    isGlobalContext: false,
    embedding: embedLexical(`${title} ${text}`),
    sourceName,
  };
}

class MultiDomainRepo implements SemanticRetrievalRepository {
  units: RetrievalUnit[] = [
    lexUnit(
      "ECL_ART_11",
      "Prohibited advertisement content",
      "An electronic advertisement must not include a false offer statement or misleading claim that deceives consumers.",
      ["misleading-claims", "advertising", "consumer-protection"],
      "Saudi E-Commerce Law",
    ),
    lexUnit(
      "PDPL_ART_15",
      "Disclosure of Personal Data",
      "The controller may not disclose personal data to third parties or share it externally except with explicit consent.",
      ["disclosure", "consent", "disclosure-restrictions"],
      "Personal Data Protection Law",
    ),
    lexUnit(
      "NCA_ECC_2_7",
      "Data and information protection",
      "Cybersecurity controls protect information assets and ensure compliance with encryption and security requirements.",
      ["cybersecurity-compliance", "systems-protection"],
      "Essential Cybersecurity Controls",
    ),
    lexUnit(
      "ECL_ART_13",
      "Delivery commitments",
      "The service provider must deliver goods within the agreed delivery timeframe and honour every order.",
      ["delivery-terms", "consumer-protection"],
      "Saudi E-Commerce Law",
    ),
  ];
  async listCandidateUnitsInOrg(): Promise<RetrievalUnit[]> {
    return this.units;
  }
  async listOutgoingDependencies(): Promise<RetrievalEdge[]> {
    return [];
  }
  async findCandidateUnitByIdInOrg(unitId: string): Promise<RetrievalUnit | null> {
    return this.units.find((u) => u.id === unitId) ?? null;
  }
}

const CATEGORY_CASES = [
  { category: "MISLEADING_CLAIM", evidence: "Our advertisement includes a false and misleading claim that deceives consumers.", anchor: "ECL_ART_11" },
  { category: "PRIVACY_CONFIDENTIALITY", evidence: "We disclose your personal data to third parties and share it externally.", anchor: "PDPL_ART_15" },
  { category: "REGULATORY_COMPLIANCE", evidence: "We comply with cybersecurity controls and meet all security and encryption requirements.", anchor: "NCA_ECC_2_7" },
  { category: "COMMERCIAL", evidence: "We guarantee delivery of every order within the agreed timeframe.", anchor: "ECL_ART_13" },
];

describe("hybrid citation selection pins the right anchor per finding category", () => {
  for (const c of CATEGORY_CASES) {
    it(`${c.category} → top citation is ${c.anchor}`, async () => {
      const citations = new FakeCitationsRepo();
      const retrieval = makeSemanticRetrieval({ embedder: lexicalEmbedder, repo: new MultiDomainRepo() });
      const n = await attachSemanticCitationsForFinding(
        { citations, retrieval, k: 5 }, // production-like; no floor
        { ...FINDING, category: c.category, matchedText: c.evidence },
      );
      expect(n).toBeGreaterThan(0);
      // The domain anchor ranks first (cosine + the category's topic boost).
      expect(citations.created[0].sourceUnitId).toBe(c.anchor);
    });
  }
});
