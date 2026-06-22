// Grounded review — the precision layer.
//
// Hands the semantic retrieval bundle (candidate articles + verbatim text) plus
// the announcement to the advisory LLM, which decides which articles are
// actually a review concern and writes the findings. Reuses the existing
// ai-review provider contract and its citation guardrail, so:
//   - the LLM sees ONLY the retrieved units (recall set), and
//   - any citation it returns is constrained to that set (no hallucinated ids).
//
// Retrieval = recall. This = precision. The cited TEXT is always the verbatim
// stored unit text. Advisory only — no final decision is set here.

import type { AIProvider, AIProviderInput, AIProviderSourceUnit } from "@/features/ai-review/types";
import { AIReviewOutputSchema, type AIReviewOutput } from "@/features/ai-review/schemas";
import { sanitizeAIOutputSourceReferences } from "@/features/ai-review/chatCompletionProvider";
import type { RetrievalBundle, RetrievedUnit } from "./semanticRetrieval";

// The slice of the retrieval service this needs — a fake can satisfy it in tests.
export interface RetrievalLike {
  retrieveBundle(input: {
    organizationId: string;
    text: string;
    k?: number;
    minScore?: number;
  }): Promise<RetrievalBundle>;
}

export interface GroundedReviewDeps {
  retrieval: RetrievalLike;
  provider: AIProvider;
}

export interface GroundedReviewInput {
  text: string;
  mode: string;
  audience?: string | null;
  organizationId?: string;
  k?: number;
  minScore?: number;
  // Advisory output language — follows the reviewed content (Arabic ad → Arabic
  // advisory). Passed straight to the provider. Omitted = English.
  language?: "en" | "ar";
}

export interface GroundedReviewResult {
  // null when nothing cleared the relevance floor — "no likely violation",
  // and the LLM is not called at all.
  output: AIReviewOutput | null;
  consideredUnits: AIProviderSourceUnit[];
  retrieved: RetrievalBundle;
}

function toSourceUnit(u: RetrievedUnit): AIProviderSourceUnit {
  return {
    sourceUnitId: u.unitKey,
    unitKey: u.unitKey,
    title: u.title,
    sourceName: u.sourceName,
    citationLabel: `${u.sourceName} — ${u.unitLabel}`,
    text: u.text,
  };
}

export async function runGroundedReview(
  deps: GroundedReviewDeps,
  input: GroundedReviewInput,
): Promise<GroundedReviewResult> {
  const bundle = await deps.retrieval.retrieveBundle({
    organizationId: input.organizationId ?? "demo",
    text: input.text,
    k: input.k,
    minScore: input.minScore,
  });

  const units = [...bundle.primary, ...bundle.context, ...bundle.related];
  if (units.length === 0) {
    // Nothing relevant — do not spend an LLM call; this is "no likely violation".
    return { output: null, consideredUnits: [], retrieved: bundle };
  }

  const approvedSourceUnits = units.map(toSourceUnit);
  const providerInput: AIProviderInput = {
    reviewRequestId: "grounded",
    inputText: input.text,
    mode: input.mode,
    audience: input.audience ?? null,
    ruleFindings: [],
    approvedSourceUnits,
    language: input.language,
  };

  const result = await deps.provider.run(providerInput);

  // Validate the provider output, then constrain citations to the retrieved set
  // (defense in depth — the chat-completion provider also does this).
  const parsed = AIReviewOutputSchema.parse(result.output);
  const allowed = new Set(approvedSourceUnits.map((u) => u.sourceUnitId));
  const output = sanitizeAIOutputSourceReferences(parsed, allowed);

  return { output, consideredUnits: approvedSourceUnits, retrieved: bundle };
}
