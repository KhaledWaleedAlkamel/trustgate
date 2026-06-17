import { describe, it, expect } from "vitest";
import type { AIProvider, AIProviderInput, AIProviderResult } from "@/features/ai-review/types";
import type { AIReviewOutput } from "@/features/ai-review/schemas";
import type { RetrievalBundle, RetrievedUnit } from "../semanticRetrieval";
import { runGroundedReview, type RetrievalLike } from "../groundedReview";

function unit(unitKey: string, role: RetrievedUnit["role"] = "PRIMARY"): RetrievedUnit {
  return {
    role,
    score: 0.7,
    unitId: `id-${unitKey}`,
    unitKey,
    unitLabel: unitKey.replace("PDPL_ART_", "Article "),
    title: `Title ${unitKey}`,
    text: `Verbatim text of ${unitKey}.`,
    sourceName: "Personal Data Protection Law",
    legalWeight: "BINDING",
    isGlobalContext: false,
  };
}

function fakeRetrieval(bundle: RetrievalBundle): RetrievalLike {
  return { async retrieveBundle() { return bundle; } };
}

// Fake provider: records the input it was given, returns a canned advisory output.
function fakeProvider(output: AIReviewOutput): { provider: AIProvider; calls: AIProviderInput[] } {
  const calls: AIProviderInput[] = [];
  const provider: AIProvider = {
    async run(input: AIProviderInput): Promise<AIProviderResult> {
      calls.push(input);
      return { output, provider: "mock", model: "fake", promptVersion: "t", tokenInput: 1, tokenOutput: 1 };
    },
  };
  return { provider, calls };
}

const baseOutput: AIReviewOutput = {
  executiveSummary: "summary",
  claims: [],
  findings: [],
  recommendations: [],
  questionsForReviewer: [],
  boundaryNotice: "advisory only",
};

describe("runGroundedReview", () => {
  it("passes the retrieved bundle to the provider as approvedSourceUnits", async () => {
    const bundle: RetrievalBundle = {
      primary: [unit("PDPL_ART_25")],
      context: [unit("PDPL_ART_1", "CONTEXT")],
      related: [unit("PDPL_ART_26", "RELATED")],
    };
    const { provider, calls } = fakeProvider(baseOutput);
    await runGroundedReview(
      { retrieval: fakeRetrieval(bundle), provider },
      { text: "some ad", mode: "PUBLIC_CLAIMS_REVIEW" },
    );
    expect(calls).toHaveLength(1);
    const ids = calls[0].approvedSourceUnits.map((u) => u.sourceUnitId).sort();
    expect(ids).toEqual(["PDPL_ART_1", "PDPL_ART_25", "PDPL_ART_26"]);
    // verbatim text is forwarded so the LLM is grounded
    expect(calls[0].approvedSourceUnits[0].text).toContain("Verbatim text");
    expect(calls[0].inputText).toBe("some ad");
  });

  it("constrains citations to retrieved units — strips hallucinated source ids", async () => {
    const bundle: RetrievalBundle = { primary: [unit("PDPL_ART_25")], context: [], related: [] };
    const withCitations: AIReviewOutput = {
      ...baseOutput,
      findings: [
        {
          category: "PRIVACY_CONFIDENTIALITY",
          severity: "YELLOW",
          title: "concern",
          explanation: "x",
          escalationRequired: false,
          sourceReferences: [
            { source_unit_id: "PDPL_ART_25" }, // retrieved — keep
            { source_unit_id: "PDPL_ART_99" }, // NOT retrieved — must be stripped
          ],
        },
      ],
    };
    const { provider } = fakeProvider(withCitations);
    const result = await runGroundedReview(
      { retrieval: fakeRetrieval(bundle), provider },
      { text: "ad", mode: "PUBLIC_CLAIMS_REVIEW" },
    );
    const refs = result.output?.findings[0].sourceReferences?.map((r) => r.source_unit_id);
    expect(refs).toEqual(["PDPL_ART_25"]);
  });

  it("returns null and does not call the provider when nothing is retrieved (no likely violation)", async () => {
    const empty: RetrievalBundle = { primary: [], context: [], related: [] };
    const { provider, calls } = fakeProvider(baseOutput);
    const result = await runGroundedReview(
      { retrieval: fakeRetrieval(empty), provider },
      { text: "the weather is nice", mode: "PUBLIC_CLAIMS_REVIEW" },
    );
    expect(result.output).toBeNull();
    expect(calls).toHaveLength(0);
  });
});
