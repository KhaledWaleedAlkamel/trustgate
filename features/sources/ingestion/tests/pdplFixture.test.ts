import { describe, it, expect } from "vitest";
import {
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
} from "../contract";
import { PDPL_DRAFT, PDPL_FILE_HASH } from "../fixtures/pdpl";

// Parse once: defaults (isGlobalContext, lifecycleStatus, dependencies) applied.
const PARSED = IngestionDocumentDraftSchema.parse(PDPL_DRAFT);

describe("PDPL golden fixture", () => {
  it("conforms to the ingestion document schema", () => {
    const res = IngestionDocumentDraftSchema.safeParse(PDPL_DRAFT);
    if (!res.success) {
      // surface the first problem for a readable failure
      throw new Error(JSON.stringify(res.error.issues.slice(0, 3), null, 2));
    }
    expect(res.success).toBe(true);
  });

  it("is internally consistent — no dup keys, every intra-doc edge resolves", () => {
    expect(validateIngestionDraft(PARSED)).toEqual([]);
  });

  it("covers all 43 articles, in order, with unique keys", () => {
    expect(PARSED.units).toHaveLength(43);
    const keys = PARSED.units.map((u) => u.unitKey);
    expect(new Set(keys).size).toBe(43);
    for (let n = 1; n <= 43; n++) {
      expect(keys).toContain(`PDPL_ART_${n}`);
    }
  });

  it("every unit carries exact, non-empty text", () => {
    for (const u of PARSED.units) {
      expect(u.text.trim().length).toBeGreaterThan(0);
    }
  });

  it("Article 1 is the global definitions unit", () => {
    const a1 = PARSED.units.find((u) => u.unitKey === "PDPL_ART_1")!;
    expect(a1.unitType).toBe("DEFINITIONS");
    expect(a1.isGlobalContext).toBe(true);
  });

  it("Article 32 is marked Repealed", () => {
    const a32 = PARSED.units.find((u) => u.unitKey === "PDPL_ART_32")!;
    expect(a32.lifecycleStatus).toBe("REPEALED");
  });

  it("captures BOTH edge kinds — explicit references and semantic links", () => {
    const origins = new Set(
      PARSED.units.flatMap((u) => u.dependencies.map((d) => d.origin)),
    );
    expect(origins.has("EXPLICIT_REFERENCE")).toBe(true);
    expect(origins.has("SEMANTIC")).toBe(true);
  });

  it("Article 16 is an explicit-reference EXCEPTION_TO Article 15", () => {
    const a16 = PARSED.units.find((u) => u.unitKey === "PDPL_ART_16")!;
    const edge = a16.dependencies.find((d) => d.toUnitKey === "PDPL_ART_15");
    expect(edge?.relation).toBe("EXCEPTION_TO");
    expect(edge?.origin).toBe("EXPLICIT_REFERENCE");
  });

  it("the advertising cluster (25, 26) is present and linked", () => {
    const a25 = PARSED.units.find((u) => u.unitKey === "PDPL_ART_25")!;
    expect(a25.topicTags).toContain("advertising");
    const targets = a25.dependencies.map((d) => d.toUnitKey);
    expect(targets).toContain("PDPL_ART_26"); // marketing
    expect(targets).toContain("PDPL_ART_5"); // consent
  });

  it("records a penalty edge (Article 35 PENALTY_FOR disclosure)", () => {
    const a35 = PARSED.units.find((u) => u.unitKey === "PDPL_ART_35")!;
    expect(a35.dependencies.some((d) => d.relation === "PENALTY_FOR")).toBe(true);
  });

  it("pins the source file hash for provenance integrity", () => {
    expect(PDPL_DRAFT.fileHash).toBe(PDPL_FILE_HASH);
    expect(PDPL_FILE_HASH).toMatch(/^[a-f0-9]{64}$/);
  });
});
