// Deterministic mock AI provider. No network, no SDK, no API key.
// Returns a shape that mirrors the schema so the service can exercise the full
// validate → persist → audit path without any external dependency.

import type {
  AIProvider,
  AIProviderInput,
  AIProviderResult,
} from "./types";
import type { AIReviewOutput } from "./schemas";

export const MOCK_MODEL = "mock-trust-gate-v1";
export const MOCK_PROMPT_VERSION = "p1.0";

const BOUNDARY_NOTICE =
  "This output is advisory and requires human review before publication or commitment. " +
  "Trust Gate does not approve, send, file, publish, or make the final internal decision on its own.";

const MOCK_SAFER_WORDING =
  "Consider narrower wording that limits use of the data to the purposes disclosed at collection, with any additional purpose subject to reviewer approval and applicable notice.";

export class MockAIProvider implements AIProvider {
  async run(input: AIProviderInput): Promise<AIProviderResult> {
    const output: AIReviewOutput = {
      executiveSummary:
        `Mock AI review for mode ${input.mode}. ` +
        `${input.ruleFindings.length} rule-based finding(s) and ${input.approvedSourceUnits.length} approved source unit(s) considered as context.`,
      claims: input.ruleFindings.map((rf) => ({
        text: rf.title,
        claimType: "AI_EXTRACTED",
        sourceStatus: "SOURCE_REQUIRED" as const,
        confidence: 0.5,
      })),
      findings: input.ruleFindings.map((rf) => ({
        category: (rf.category as AIReviewOutput["findings"][number]["category"]),
        severity: (rf.severity as AIReviewOutput["findings"][number]["severity"]),
        title: `AI: ${rf.title}`,
        explanation: `AI cross-check of rule-based observation: ${rf.explanation}`,
        evidence: "Mock advisory recommendation for reviewer wording.",
        escalationRequired: rf.severity === "RED" || rf.severity === "BLACK",
      })),
      recommendations: input.ruleFindings.map((rf) => ({
        findingTitle: `AI: ${rf.title}`,
        action: "Review the flagged span and consider safer wording before external use.",
        saferWording: MOCK_SAFER_WORDING,
        ownerRole: "REVIEWER",
      })),
      questionsForReviewer: [
        "Is the audience appropriate for the level of risk?",
        "Are factual claims supported by approved sources?",
      ],
      boundaryNotice: BOUNDARY_NOTICE,
    };

    const serialized = JSON.stringify(output);
    return {
      output,
      provider: "mock",
      model: MOCK_MODEL,
      promptVersion: MOCK_PROMPT_VERSION,
      tokenInput: input.inputText.length,
      tokenOutput: serialized.length,
    };
  }
}

export const mockAIProvider: AIProvider = new MockAIProvider();
