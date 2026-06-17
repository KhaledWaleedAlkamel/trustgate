import { describe, it, expect } from "vitest";
import {
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
} from "../contract";
import { PDPL_IR_DRAFT } from "../fixtures/pdplImplementingRegulation";

const PARSED = IngestionDocumentDraftSchema.parse(PDPL_IR_DRAFT);

describe("PDPL Implementing Regulation golden fixture", () => {
  it("conforms to the ingestion document schema", () => {
    const res = IngestionDocumentDraftSchema.safeParse(PDPL_IR_DRAFT);
    if (!res.success) throw new Error(JSON.stringify(res.error.issues.slice(0, 5), null, 2));
    expect(res.success).toBe(true);
  });

  it("covers all 38 articles, in order, with unique keys", () => {
    expect(PARSED.units).toHaveLength(38);
    const keys = PARSED.units.map((u) => u.unitKey);
    expect(new Set(keys).size).toBe(38);
    for (let n = 1; n <= 38; n++) expect(keys).toContain(`PDPL_IR_ART_${n}`);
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
    const a1 = PARSED.units.find((u) => u.unitKey === "PDPL_IR_ART_1")!;
    expect(a1.unitType).toBe("DEFINITIONS");
    expect(a1.isGlobalContext).toBe(true);
  });

  it("Article 28 anchors advertising-consent review", () => {
    const a28 = PARSED.units.find((u) => u.unitKey === "PDPL_IR_ART_28")!;
    expect(a28.topicTags).toContain("advertising");
    expect(a28.topicTags).toContain("consent");
    expect(a28.text.toLowerCase()).toMatch(/advertising or awareness|obtain consent/);
  });

  it("Article 29 anchors direct-marketing review and cross-references the Consent article", () => {
    const a29 = PARSED.units.find((u) => u.unitKey === "PDPL_IR_ART_29")!;
    expect(a29.topicTags).toContain("direct-marketing");
    expect(a29.dependencies.map((d) => d.toUnitKey)).toContain("PDPL_IR_ART_11");
  });

  it("Article 24 carries the 72-hour breach-notification obligation", () => {
    const a24 = PARSED.units.find((u) => u.unitKey === "PDPL_IR_ART_24")!;
    expect(a24.topicTags).toContain("breach-notification");
    expect(a24.text).toMatch(/72|seventy-two/i);
  });

  it("carries the language tag and correct sourceKey", () => {
    expect(PARSED.language).toBe("en");
    expect(PARSED.sourceKey).toBe("sa-pdpl-ir-full");
  });
});
