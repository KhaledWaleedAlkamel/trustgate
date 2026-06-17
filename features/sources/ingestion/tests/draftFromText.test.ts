import { describe, it, expect } from "vitest";
import { draftDocumentFromText, type DraftProvider } from "../draftFromText";

const profile = {
  sourceType: "LAW",
  structureType: "ARTICLE_BASED",
  defaultUnitType: "ARTICLE",
  hasChapters: false,
  hasDefinitions: true,
  hasExamples: false,
  dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
  citationStyle: "ARTICLE_AND_TITLE",
};

const meta = {
  sourceKey: "sa-test-law",
  name: "Test Law",
  fileHash: "a".repeat(64),
  profile,
};

// A provider that returns whatever raw string it's given.
function fakeProvider(raw: string): DraftProvider {
  return { async complete() { return raw; } };
}

const validUnits = JSON.stringify({
  units: [
    {
      sourceKey: "sa-test-law", unitKey: "TL_ART_1", unitLabel: "Article 1",
      title: "Definitions", text: "Personal Data means ...", unitType: "DEFINITIONS",
      legalWeight: "CONTEXT_ONLY", topicTags: ["definitions"], isGlobalContext: true,
      dependencies: [],
    },
    {
      sourceKey: "sa-test-law", unitKey: "TL_ART_2", unitLabel: "Article 2",
      title: "Consent", text: "Consent is required ...", unitType: "ARTICLE",
      legalWeight: "BINDING", topicTags: ["consent"],
      dependencies: [{ toUnitKey: "TL_ART_1", relation: "DEPENDS_ON", origin: "SEMANTIC" }],
    },
  ],
});

describe("draftDocumentFromText", () => {
  it("assembles + validates a well-formed LLM draft", async () => {
    const { draft, issues } = await draftDocumentFromText(
      { provider: fakeProvider(validUnits) },
      { ...meta, text: "Article 1 ... Article 2 ..." },
    );
    expect(issues).toEqual([]);
    expect(draft).not.toBeNull();
    expect(draft!.units).toHaveLength(2);
    expect(draft!.sourceKey).toBe("sa-test-law");
  });

  it("carries a language tag through to the draft (language-aware)", async () => {
    const { draft } = await draftDocumentFromText(
      { provider: fakeProvider(validUnits) },
      { ...meta, text: "...", language: "ar" },
    );
    expect(draft!.language).toBe("ar");
  });

  it("tolerates the LLM wrapping units in a markdown code fence", async () => {
    const fenced = "```json\n" + validUnits + "\n```";
    const { draft, issues } = await draftDocumentFromText(
      { provider: fakeProvider(fenced) },
      { ...meta, text: "..." },
    );
    expect(issues).toEqual([]);
    expect(draft!.units).toHaveLength(2);
  });

  it("returns null draft + issues on invalid JSON", async () => {
    const { draft, issues } = await draftDocumentFromText(
      { provider: fakeProvider("not json at all") },
      { ...meta, text: "..." },
    );
    expect(draft).toBeNull();
    expect(issues.some((i) => /json/i.test(i))).toBe(true);
  });

  it("returns null draft + issues when a unit violates the schema (unknown topic tag)", async () => {
    const badTopic = JSON.stringify({
      units: [{
        sourceKey: "sa-test-law", unitKey: "TL_ART_1", unitLabel: "Article 1",
        title: "x", text: "y", unitType: "ARTICLE", legalWeight: "BINDING",
        topicTags: ["totally-made-up-topic"], dependencies: [],
      }],
    });
    const { draft, issues } = await draftDocumentFromText(
      { provider: fakeProvider(badTopic) },
      { ...meta, text: "..." },
    );
    expect(draft).toBeNull();
    expect(issues.length).toBeGreaterThan(0);
  });

  it("surfaces cross-unit issues (unresolved edge) but still returns the draft for human fixing", async () => {
    const ghostEdge = JSON.stringify({
      units: [{
        sourceKey: "sa-test-law", unitKey: "TL_ART_1", unitLabel: "Article 1",
        title: "x", text: "y", unitType: "ARTICLE", legalWeight: "BINDING",
        topicTags: ["consent"],
        dependencies: [{ toUnitKey: "TL_ART_999", relation: "DEPENDS_ON", origin: "EXPLICIT_REFERENCE" }],
      }],
    });
    const { draft, issues } = await draftDocumentFromText(
      { provider: fakeProvider(ghostEdge) },
      { ...meta, text: "..." },
    );
    expect(draft).not.toBeNull(); // schema is fine
    expect(issues.some((i) => /TL_ART_999|unresolved/i.test(i))).toBe(true);
  });
});
