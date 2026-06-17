import { describe, it, expect } from "vitest";
import type { Embedder } from "@/lib/sources/embedding";
import {
  makeSemanticRetrieval,
  type RetrievalUnit,
  type RetrievalEdge,
  type SemanticRetrievalRepository,
} from "../semanticRetrieval";

// ---- deterministic keyword "embedding" ------------------------------------
// A tiny stand-in for a real model: each dimension is a keyword; the vector is
// 1 where the keyword appears. Cosine then reflects keyword overlap, which is
// enough to exercise the retrieval logic deterministically.
const DIMS = [
  "advertising", "email", "marketing", "consent",
  "definitions", "breach", "security", "personal", "data",
];
function vec(text: string): number[] {
  const t = text.toLowerCase();
  return DIMS.map((d) => (t.includes(d) ? 1 : 0));
}
const stubEmbedder: Embedder = {
  model: "stub-keyword",
  dimensions: DIMS.length,
  async embed(text: string) {
    return vec(text);
  },
};

// ---- fake repo: stores richer records, returns only approved+active+in-org -
interface StoredUnit extends RetrievalUnit {
  organizationId: string;
  approvalStatus: "DRAFT" | "APPROVED";
  lifecycleStatus: "ACTIVE" | "REPEALED" | "SUPERSEDED";
}
function unit(
  partial: Partial<StoredUnit> & { id: string; unitKey: string; text: string },
): StoredUnit {
  return {
    organizationId: "org-a",
    approvalStatus: "APPROVED",
    lifecycleStatus: "ACTIVE",
    unitLabel: partial.unitKey.replace("PDPL_ART_", "Article "),
    title: partial.unitKey,
    legalWeight: "BINDING",
    topicTags: [],
    isGlobalContext: false,
    sourceName: "Personal Data Protection Law",
    embedding: vec(`${partial.title ?? ""} ${partial.text}`),
    ...partial,
  };
}
class FakeRetrievalRepo implements SemanticRetrievalRepository {
  units: StoredUnit[] = [];
  edges: Array<{ fromId: string } & RetrievalEdge> = [];
  private candidates(orgId: string) {
    return this.units.filter(
      (u) =>
        u.organizationId === orgId &&
        u.approvalStatus === "APPROVED" &&
        u.lifecycleStatus === "ACTIVE",
    );
  }
  async listCandidateUnitsInOrg(orgId: string) {
    return this.candidates(orgId);
  }
  async listOutgoingDependencies(fromId: string) {
    return this.edges.filter((e) => e.fromId === fromId);
  }
  async findCandidateUnitByIdInOrg(unitId: string, orgId: string) {
    return this.candidates(orgId).find((u) => u.id === unitId) ?? null;
  }
}

function corpus() {
  const repo = new FakeRetrievalRepo();
  repo.units.push(
    unit({ id: "u1", unitKey: "PDPL_ART_1", title: "Definitions", text: "personal data definitions", legalWeight: "CONTEXT_ONLY", isGlobalContext: true }),
    unit({ id: "u5", unitKey: "PDPL_ART_5", title: "Consent", text: "consent for processing personal data" }),
    unit({ id: "u25", unitKey: "PDPL_ART_25", title: "Advertising", text: "advertising email consent personal data" }),
    unit({ id: "u26", unitKey: "PDPL_ART_26", title: "Marketing", text: "marketing consent personal data" }),
    unit({ id: "u19", unitKey: "PDPL_ART_19", title: "Security", text: "security safeguards personal data" }),
    unit({ id: "u20", unitKey: "PDPL_ART_20", title: "Breach", text: "breach security personal data" }),
  );
  // Article 25 -> 5 (context), 26 (related), 1 (context, global)
  repo.edges.push(
    { fromId: "u25", toUnitId: "u5", relation: "DEPENDS_ON" },
    { fromId: "u25", toUnitId: "u26", relation: "RELATED_TO" },
    { fromId: "u25", toUnitId: "u1", relation: "DEPENDS_ON" },
  );
  return repo;
}

const ADVERT_QUERY = "We will email you our latest advertising offers";

describe("semantic retrieval bundle", () => {
  it("returns the semantically-closest unit as the top primary", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY });
    expect(bundle.primary[0].unitKey).toBe("PDPL_ART_25");
  });

  it("honors k and never exceeds it for primaries", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY, k: 2 });
    expect(bundle.primary.length).toBeLessThanOrEqual(2);
  });

  it("pulls DEPENDS_ON targets in as required context (incl. the global definitions)", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY, k: 1 });
    const contextKeys = bundle.context.map((u) => u.unitKey);
    expect(contextKeys).toContain("PDPL_ART_5"); // consent
    expect(contextKeys).toContain("PDPL_ART_1"); // global definitions
  });

  it("pulls RELATED_TO targets in as related", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY, k: 1 });
    expect(bundle.related.map((u) => u.unitKey)).toContain("PDPL_ART_26"); // marketing
  });

  it("never returns DRAFT or cross-org units (approval gate + org-scope at retrieval)", async () => {
    const repo = corpus();
    repo.units.push(
      unit({ id: "uD", unitKey: "PDPL_ART_99", title: "Advertising draft", text: "advertising email", approvalStatus: "DRAFT" }),
      unit({ id: "uX", unitKey: "PDPL_ART_98", title: "Advertising other org", text: "advertising email", organizationId: "org-b" }),
    );
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY });
    const all = [...bundle.primary, ...bundle.context, ...bundle.related].map((u) => u.unitKey);
    expect(all).not.toContain("PDPL_ART_99");
    expect(all).not.toContain("PDPL_ART_98");
  });

  it("breaks cosine ties by legal weight (BINDING above CONTEXT_ONLY)", async () => {
    const repo = new FakeRetrievalRepo();
    repo.units.push(
      unit({ id: "a", unitKey: "PDPL_ART_A", title: "x", text: "advertising email", legalWeight: "CONTEXT_ONLY" }),
      unit({ id: "b", unitKey: "PDPL_ART_B", title: "x", text: "advertising email", legalWeight: "BINDING" }),
    );
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY });
    expect(bundle.primary[0].unitKey).toBe("PDPL_ART_B");
  });

  it("is deterministic — same query, same ordered bundle", async () => {
    const svc1 = makeSemanticRetrieval({ embedder: stubEmbedder, repo: corpus() });
    const svc2 = makeSemanticRetrieval({ embedder: stubEmbedder, repo: corpus() });
    const a = await svc1.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY });
    const b = await svc2.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY });
    expect(a.primary.map((u) => u.unitKey)).toEqual(b.primary.map((u) => u.unitKey));
  });

  it("carries citation fields (doc name + article label) for the hover surface", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY, k: 1 });
    const top = bundle.primary[0];
    expect(top.sourceName).toBe("Personal Data Protection Law");
    expect(top.unitLabel).toBe("Article 25");
    expect(top.text.length).toBeGreaterThan(0);
  });

  it("gates out everything below the relevance floor (no likely violation → empty bundle)", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    // minScore above any achievable score (cosine ≤ 1 + small weight prior).
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: ADVERT_QUERY, minScore: 2 });
    expect(bundle.primary).toHaveLength(0);
    expect(bundle.context).toHaveLength(0); // global definitions suppressed too
    expect(bundle.related).toHaveLength(0);
  });

  it("excludes units with no semantic overlap from primaries", async () => {
    const repo = corpus();
    const svc = makeSemanticRetrieval({ embedder: stubEmbedder, repo });
    // a breach/security query should not surface the advertising article as primary
    const bundle = await svc.retrieveBundle({ organizationId: "org-a", text: "data breach security incident" });
    expect(bundle.primary.map((u) => u.unitKey)).not.toContain("PDPL_ART_25");
  });
});
