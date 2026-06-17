import { describe, it, expect } from "vitest";
import {
  SourceUnitDraftSchema,
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
} from "../contract";
import { TOPICS, isTopic } from "@/lib/sources/topics";

// A minimal valid unit used as a base for focused mutations.
function baseUnit(overrides: Record<string, unknown> = {}) {
  return {
    sourceKey: "sa-pdpl",
    unitKey: "PDPL_ARTICLE_25_ADVERTISING",
    unitLabel: "Article 25",
    title: "Advertising and awareness-raising materials",
    text: "Controller may not use personal means of communication... unless prior consent.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["advertising", "consent"],
    dependencies: [],
    ...overrides,
  };
}

describe("topic taxonomy", () => {
  it("is a non-empty controlled vocabulary of unique slugs", () => {
    expect(TOPICS.length).toBeGreaterThan(0);
    expect(new Set(TOPICS).size).toBe(TOPICS.length);
    // slugs are kebab-case
    for (const t of TOPICS) expect(t).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it("isTopic guards membership", () => {
    expect(isTopic("advertising")).toBe(true);
    expect(isTopic("not-a-real-topic")).toBe(false);
  });
});

describe("SourceUnitDraftSchema", () => {
  it("accepts a valid unit", () => {
    expect(SourceUnitDraftSchema.safeParse(baseUnit()).success).toBe(true);
  });

  it("rejects empty text (exact text is mandatory)", () => {
    expect(SourceUnitDraftSchema.safeParse(baseUnit({ text: "" })).success).toBe(
      false,
    );
  });

  it("rejects unknown topic tags (controlled vocabulary enforced)", () => {
    const res = SourceUnitDraftSchema.safeParse(
      baseUnit({ topicTags: ["advertising", "totally-made-up"] }),
    );
    expect(res.success).toBe(false);
  });

  it("rejects an invalid legalWeight", () => {
    expect(
      SourceUnitDraftSchema.safeParse(baseUnit({ legalWeight: "VERY_BINDING" }))
        .success,
    ).toBe(false);
  });

  it("rejects an invalid unitType", () => {
    expect(
      SourceUnitDraftSchema.safeParse(baseUnit({ unitType: "PARAGRAPH" }))
        .success,
    ).toBe(false);
  });

  it("defaults isGlobalContext to false and lifecycleStatus to ACTIVE", () => {
    const parsed = SourceUnitDraftSchema.parse(baseUnit());
    expect(parsed.isGlobalContext).toBe(false);
    expect(parsed.lifecycleStatus).toBe("ACTIVE");
  });

  it("accepts a repealed unit", () => {
    const res = SourceUnitDraftSchema.safeParse(
      baseUnit({
        unitKey: "PDPL_ARTICLE_32_REPEALED",
        unitLabel: "Article 32",
        title: "Repealed",
        text: "Repealed.",
        legalWeight: "CONTEXT_ONLY",
        lifecycleStatus: "REPEALED",
        topicTags: [],
      }),
    );
    expect(res.success).toBe(true);
  });

  it("captures dependency edges with relation + origin", () => {
    const res = SourceUnitDraftSchema.safeParse(
      baseUnit({
        dependencies: [
          { toUnitKey: "PDPL_ARTICLE_5_CONSENT", relation: "DEPENDS_ON", origin: "SEMANTIC" },
          { toUnitKey: "PDPL_ARTICLE_26_MARKETING", relation: "RELATED_TO", origin: "EXPLICIT_REFERENCE" },
        ],
      }),
    );
    expect(res.success).toBe(true);
  });

  it("rejects a dependency with an unknown relation", () => {
    const res = SourceUnitDraftSchema.safeParse(
      baseUnit({
        dependencies: [
          { toUnitKey: "PDPL_ARTICLE_5_CONSENT", relation: "POINTS_AT", origin: "SEMANTIC" },
        ],
      }),
    );
    expect(res.success).toBe(false);
  });
});

describe("validateIngestionDraft (cross-unit invariants)", () => {
  function doc(units: unknown[]) {
    return {
      sourceKey: "sa-pdpl",
      name: "Personal Data Protection Law",
      fileHash: "f832f3024543ddf3efdbabbae14d6b302d07fcde8e3e9bb2ef7abbeb84b0790c",
      profile: {
        sourceType: "LAW",
        structureType: "ARTICLE_BASED",
        defaultUnitType: "ARTICLE",
        hasChapters: false,
        hasDefinitions: true,
        hasExamples: false,
        dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
        citationStyle: "ARTICLE_AND_TITLE",
      },
      units,
    };
  }

  it("accepts a well-formed document draft", () => {
    const parsed = IngestionDocumentDraftSchema.parse(
      doc([
        baseUnit({ unitKey: "PDPL_ARTICLE_5_CONSENT", unitLabel: "Article 5", topicTags: ["consent"], text: "Consent rule." }),
        baseUnit({
          dependencies: [{ toUnitKey: "PDPL_ARTICLE_5_CONSENT", relation: "DEPENDS_ON", origin: "SEMANTIC" }],
        }),
      ]),
    );
    const errors = validateIngestionDraft(parsed);
    expect(errors).toEqual([]);
  });

  it("flags duplicate unitKeys", () => {
    const parsed = IngestionDocumentDraftSchema.parse(
      doc([baseUnit(), baseUnit({ text: "different text" })]),
    );
    const errors = validateIngestionDraft(parsed);
    expect(errors.some((e) => /duplicate/i.test(e))).toBe(true);
  });

  it("flags a dependency that points to a missing unit in the same doc", () => {
    const parsed = IngestionDocumentDraftSchema.parse(
      doc([
        baseUnit({
          dependencies: [{ toUnitKey: "PDPL_ARTICLE_999_GHOST", relation: "DEPENDS_ON", origin: "EXPLICIT_REFERENCE" }],
        }),
      ]),
    );
    const errors = validateIngestionDraft(parsed);
    expect(errors.some((e) => /unresolved|missing|PDPL_ARTICLE_999_GHOST/i.test(e))).toBe(true);
  });

  it("allows a cross-doc dependency (skipped from intra-doc resolution)", () => {
    const parsed = IngestionDocumentDraftSchema.parse(
      doc([
        baseUnit({
          dependencies: [{ toUnitKey: "ECL_ARTICLE_5", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE", crossDoc: true }],
        }),
      ]),
    );
    const errors = validateIngestionDraft(parsed);
    expect(errors).toEqual([]);
  });
});
