import { describe, it, expect } from "vitest";
import {
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
} from "../contract";
import { ECL_DRAFT } from "../fixtures/ecommerceLawFull";

const PARSED = IngestionDocumentDraftSchema.parse(ECL_DRAFT);

describe("Saudi E-Commerce Law golden fixture", () => {
  it("conforms to the ingestion document schema", () => {
    const res = IngestionDocumentDraftSchema.safeParse(ECL_DRAFT);
    if (!res.success) throw new Error(JSON.stringify(res.error.issues.slice(0, 3), null, 2));
    expect(res.success).toBe(true);
  });

  it("covers all 26 articles, in order, with unique keys", () => {
    expect(PARSED.units).toHaveLength(26);
    const keys = PARSED.units.map((u) => u.unitKey);
    expect(new Set(keys).size).toBe(26);
    for (let n = 1; n <= 26; n++) expect(keys).toContain(`ECL_ART_${n}`);
  });

  it("is internally consistent — every intra-doc edge resolves", () => {
    expect(validateIngestionDraft(PARSED)).toEqual([]);
  });

  it("every unit carries non-empty text and at least one topic tag", () => {
    for (const u of PARSED.units) {
      expect(u.text.trim().length).toBeGreaterThan(0);
      expect(u.topicTags.length).toBeGreaterThan(0);
    }
  });

  it("Article 1 is the global definitions unit", () => {
    const a1 = PARSED.units.find((u) => u.unitKey === "ECL_ART_1")!;
    expect(a1.unitType).toBe("DEFINITIONS");
    expect(a1.isGlobalContext).toBe(true);
  });

  it("Article 11 anchors misleading-advertising review", () => {
    const a11 = PARSED.units.find((u) => u.unitKey === "ECL_ART_11")!;
    expect(a11.topicTags).toContain("misleading-claims");
    expect(a11.text.toLowerCase()).toMatch(/false offer|misrepresentation|misleads/);
  });

  it("Article 12 explicitly cross-references the ad articles and penalties", () => {
    const a12 = PARSED.units.find((u) => u.unitKey === "ECL_ART_12")!;
    const targets = a12.dependencies.map((d) => d.toUnitKey);
    expect(targets).toEqual(expect.arrayContaining(["ECL_ART_10", "ECL_ART_11", "ECL_ART_18"]));
  });

  it("carries the language tag and correct sourceKey", () => {
    expect(PARSED.language).toBe("en");
    expect(PARSED.sourceKey).toBe("sa-ecommerce-law-full");
  });
});
