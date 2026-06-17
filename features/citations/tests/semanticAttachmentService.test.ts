import { describe, it, expect } from "vitest";
import type { CitationsRepository } from "../repository";
import type { CitationRecord, CreateCitationInput } from "../types";
import type {
  RetrievalBundle,
  RetrievedUnit,
  SemanticRetrievalInput,
  SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";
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
