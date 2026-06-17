import { describe, it, expect } from "vitest";
import {
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
} from "../contract";
import { NCA_ECC_DRAFT } from "../fixtures/ncaEcc";

const PARSED = IngestionDocumentDraftSchema.parse(NCA_ECC_DRAFT);

// Expected subdomain keys: 1-1..1-10, 2-1..2-15, 3-1, 4-1, 4-2 = 28.
const EXPECTED_KEYS = [
  ...Array.from({ length: 10 }, (_, i) => `NCA_ECC_1_${i + 1}`),
  ...Array.from({ length: 15 }, (_, i) => `NCA_ECC_2_${i + 1}`),
  "NCA_ECC_3_1",
  "NCA_ECC_4_1",
  "NCA_ECC_4_2",
];

describe("NCA ECC golden fixture", () => {
  it("conforms to the ingestion document schema", () => {
    const res = IngestionDocumentDraftSchema.safeParse(NCA_ECC_DRAFT);
    if (!res.success) throw new Error(JSON.stringify(res.error.issues.slice(0, 3), null, 2));
    expect(res.success).toBe(true);
  });

  it("covers all 28 subdomains with unique keys", () => {
    expect(PARSED.units).toHaveLength(28);
    const keys = PARSED.units.map((u) => u.unitKey);
    expect(new Set(keys).size).toBe(28);
    for (const k of EXPECTED_KEYS) expect(keys).toContain(k);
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

  it("Cloud (4-2) explicitly depends on Third-Party (4-1)", () => {
    const cloud = PARSED.units.find((u) => u.unitKey === "NCA_ECC_4_2")!;
    const edge = cloud.dependencies.find((d) => d.toUnitKey === "NCA_ECC_4_1");
    expect(edge?.relation).toBe("DEPENDS_ON");
    expect(edge?.origin).toBe("EXPLICIT_REFERENCE");
  });

  it("uses the (control-hierarchy) MIXED structure profile", () => {
    expect(PARSED.profile.structureType).toBe("MIXED");
    expect(PARSED.profile.defaultUnitType).toBe("CONTROL");
  });
});
