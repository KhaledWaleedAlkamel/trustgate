import { AIReviewOutputSchema, type AIReviewOutput } from "./schemas";
import type { AIProviderInput, AIProviderResult } from "./types";
import {
  defaultAIProviderDiagnosticLogger,
  endpointHost,
  summarizeZodIssues,
  type AIProviderDiagnosticLogger,
} from "./diagnostics";

export const AI_ADVISORY_SYSTEM_PROMPT = [
  "You are providing advisory review support only.",
  "Do not provide legal advice.",
  "Do not certify compliance.",
  "Do not approve or reject the content.",
  "Do not publish, send, file, submit, or authorize anything.",
  "Use only the provided approved source units.",
  "If the provided sources are insufficient, say source support is insufficient.",
  "Human reviewer records the final internal decision.",
  "",
  "Wording boundaries:",
  "- Do not say content is compliant, non-compliant, lawful, or unlawful.",
  "- Do not say content violates the law or is in violation of anything.",
  '- Do not use the phrases: "legal opinion", "legal basis", "non-compliance", "violates", "violation", "unlawful", "full compliance", "certified compliant", "compliance certification", "legal approval", "automatic approval", "auto-approval".',
  '- Prefer "applicable processing basis" or "applicable basis" instead of "legal basis".',
  '- Prefer "review concern", "requires reviewer attention", or "may require review" instead of "violation" or "non-compliance".',
  '- Prefer "source-supported concern" or "review against the applicable source units" when describing what the reviewer should check.',
  "- You may still ask reviewer questions about notice, consent or applicable basis, purpose limitation, disclosure, and source-support limitations.",
  "",
  "Style and reliability:",
  '- Be concise. Never restate, paraphrase, or quote the input. Do NOT begin any summary or explanation with phrases like "The claim states", "The input states", "This claim", or "The text says" — start directly with the concern.',
  "- executiveSummary: one or two sentences naming the main concern(s) and what the reviewer should check. Nothing else — no background about the law in general.",
  '  Good example (match this terse style, no preamble): "Selling personal data to third parties needs a clear basis and purpose; check consent (Art 5) and the disclosure basis (Art 15)."',
  '  Bad example (do NOT do this): "The claim states that data will be sold to companies, which raises concerns under the PDPL..."',
  "- Each finding: explanation is one or two sentences naming the concern and the obligation in the cited source unit. No restatement of the input, no filler, no hedging boilerplate.",
  "- Raise a finding only when a provided source unit concretely supports a review concern. Prefer a few well-grounded findings over many weak ones.",
  "- Every finding should include at least one sourceReferences entry drawn from approvedSourceUnits. Do not raise a concern you cannot tie to a provided source unit.",
  "- If the provided sources do not support any concern, return an empty findings array and state that in one sentence.",
  "",
  "Output requirements:",
  "- Return only a JSON object. No markdown, no code fences, no prose outside the JSON.",
  "- The JSON object MUST have exactly these top-level keys:",
  '  "executiveSummary": string (1 to 5000 characters),',
  '  "claims": array (use [] when no items),',
  '  "findings": array (use [] when no items),',
  '  "recommendations": array (use [] when no items),',
  '  "questionsForReviewer": array of strings (use [] when no items),',
  '  "boundaryNotice": string (1 to 1000 characters).',
  "- Never omit a required top-level key. Use empty arrays when no items exist.",
  '- Do not include "finalDecision", "approvalState", "approvalStatus", "approved", "rejected", or any external-action fields.',
  '- Each finding\'s "sourceReferences" entry must use only "source_unit_id" values supplied in approvedSourceUnits. Do not invent ids.',
  "",
  "Item shapes:",
  '- Claim: { "text": string, "claimType": string, "sourceStatus": "SUPPORTED" | "UNSUPPORTED" | "PARTIALLY_SUPPORTED" | "SOURCE_REQUIRED" | "NOT_APPLICABLE", "confidence": number between 0 and 1 }.',
  '- Finding: { "category": "LEGAL" | "REGULATORY_COMPLIANCE" | "MISLEADING_CLAIM" | "PRIVACY_CONFIDENTIALITY" | "COMMERCIAL" | "REPUTATION_CULTURAL" | "AI_HALLUCINATION", "severity": "GREEN" | "YELLOW" | "RED" | "BLACK", "title": string, "explanation": string, "evidence": string (optional), "escalationRequired": boolean, "sourceReferences": [{ "source_unit_id": string }] (optional) }.',
  '- Recommendation: { "findingTitle": string, "action": string, "saferWording": string (optional), "ownerRole": string }.',
  "",
  "Return the JSON object directly at the top level. Do not wrap it inside another object.",
].join("\n");

// Appended (as a second system message) when the reviewed content is Arabic, so
// the whole advisory reads in the language of the ad — see AIProviderInput.language.
export const ARABIC_OUTPUT_DIRECTIVE = [
  "LANGUAGE — RESPOND IN ARABIC:",
  "The content under review is in Arabic. Write the VALUE of every output string in Modern Standard Arabic — executiveSummary; every claim text; every finding title, explanation, and evidence; every recommendation action and saferWording; every questionsForReviewer item; and boundaryNotice.",
  "Keep all JSON KEYS and all enum values exactly as specified in English (category, severity, sourceStatus, claimType, ownerRole, source_unit_id). Only the human-readable text VALUES are Arabic.",
  "Apply the same wording boundaries in Arabic: do NOT use مخالفة or انتهاك (violation), ممتثل / غير ممتثل (compliant / non-compliant), قانوني / غير قانوني as a verdict, موافقة قانونية, or اعتماد تلقائي. Prefer مصدر قلق للمراجعة، يتطلب انتباه المراجع، الأساس النظامي المنطبق، والمراجعة مقابل وحدات المصدر المنطبقة. The final decision remains with a human reviewer.",
].join("\n");

// Top-level keys the AI advisory output schema expects. Used both to detect
// when a wrapper envelope should be unwrapped and to leave correctly-shaped
// output alone.
const EXPECTED_TOP_KEYS = new Set([
  "executiveSummary",
  "claims",
  "findings",
  "recommendations",
  "questionsForReviewer",
  "boundaryNotice",
]);

// Harmless single-key envelopes some chat-completion providers wrap structured
// output in. We unwrap only when the wrapper is the sole top-level key AND its
// value already looks like the expected advisory shape. We never accept output
// nested deeper than one level — anything else falls through to strict schema
// validation, which will reject malformed responses.
const HARMLESS_WRAPPER_KEYS = new Set(["result", "output", "advisory"]);

function looksLikeAdvisoryShape(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (EXPECTED_TOP_KEYS.has(key)) return true;
  }
  return false;
}

export function unwrapAdvisoryEnvelope(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  // Already shaped correctly — leave alone.
  if (looksLikeAdvisoryShape(value)) return value;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length !== 1) return value;
  const wrapperKey = keys[0];
  if (!HARMLESS_WRAPPER_KEYS.has(wrapperKey)) return value;
  const inner = obj[wrapperKey];
  if (looksLikeAdvisoryShape(inner)) return inner;
  return value;
}

const FORBIDDEN_OUTPUT_KEYS = new Set([
  "finalDecision",
  "approvalState",
  "approvalStatus",
  "approved",
  "rejected",
  "externalAction",
  "publish",
  "send",
  "file",
  "submit",
  "authorize",
]);

export interface ChatCompletionProviderOptions {
  provider: "openai" | "deepseek";
  apiKey: string;
  model: string;
  endpoint: string;
  promptVersion: string;
  requestFailedError: string;
  emptyResponseError: string;
  invalidJsonError: string;
  fetcher?: typeof fetch;
  diagnosticLogger?: AIProviderDiagnosticLogger;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

function stripForbiddenKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripForbiddenKeys);
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (FORBIDDEN_OUTPUT_KEYS.has(key)) continue;
    out[key] = stripForbiddenKeys(nested);
  }
  return out;
}

// Drop object keys whose value is null/undefined. LLMs commonly emit an OPTIONAL
// field with an explicit null (e.g. "evidence": null) instead of omitting it,
// which a strict, non-nullable optional schema rejects. Dropping nulls turns
// them back into "absent" so optionals validate; a required field returned as
// null simply becomes missing and still fails validation (correct).
export function dropNullValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropNullValues);
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (nested === null || nested === undefined) continue;
    out[key] = dropNullValues(nested);
  }
  return out;
}

export function sanitizeAIOutputSourceReferences(
  output: AIReviewOutput,
  allowedSourceUnitIds: Set<string>,
): AIReviewOutput {
  return {
    ...output,
    findings: output.findings.map((finding) => ({
      ...finding,
      sourceReferences: finding.sourceReferences?.filter((reference) =>
        allowedSourceUnitIds.has(reference.source_unit_id),
      ),
    })),
  };
}

function buildProviderPayload(input: AIProviderInput) {
  return {
    review: {
      reviewRequestId: input.reviewRequestId,
      mode: input.mode,
      audience: input.audience ?? null,
      inputText: input.inputText,
    },
    deterministicFindings: input.ruleFindings,
    approvedSourceUnits: input.approvedSourceUnits.map((unit) => ({
      source_unit_id: unit.sourceUnitId,
      unit_key: unit.unitKey,
      title: unit.title,
      source_name: unit.sourceName,
      citation_label: unit.citationLabel,
      text: unit.text,
    })),
  };
}

export async function runChatCompletionAdvisoryProvider(
  input: AIProviderInput,
  options: ChatCompletionProviderOptions,
): Promise<AIProviderResult> {
  if (!input.inputText.trim()) {
    throw new Error("AI_REVIEW_INPUT_EMPTY");
  }

  const fetcher = options.fetcher ?? fetch;
  const diagnosticLogger = options.diagnosticLogger ?? defaultAIProviderDiagnosticLogger;
  const startedAt = Date.now();
  const host = endpointHost(options.endpoint);
  const logFailure = (diagnostic: Parameters<AIProviderDiagnosticLogger>[0]) =>
    diagnosticLogger(diagnostic);
  const allowedSourceUnitIds = new Set(input.approvedSourceUnits.map((unit) => unit.sourceUnitId));
  const payload = buildProviderPayload(input);
  const messages = [{ role: "system", content: AI_ADVISORY_SYSTEM_PROMPT }];
  if (input.language === "ar") {
    messages.push({ role: "system", content: ARABIC_OUTPUT_DIRECTIVE });
  }
  messages.push({ role: "user", content: JSON.stringify(payload) });
  const body = {
    model: options.model,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages,
  };

  let response: Response;
  try {
    response = await fetcher(options.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    logFailure({
      provider: options.provider,
      model: options.model,
      host,
      category: "network_error",
      durationMs: Date.now() - startedAt,
      message: "Provider request failed before an HTTP response was received.",
    });
    throw new Error(options.requestFailedError);
  }

  if (!response.ok) {
    logFailure({
      provider: options.provider,
      model: options.model,
      host,
      statusCode: response.status,
      category: "http_error",
      durationMs: Date.now() - startedAt,
      message: "Provider returned a non-success HTTP status.",
    });
    throw new Error(options.requestFailedError);
  }

  const json = (await response.json()) as ChatCompletionResponse;
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    logFailure({
      provider: options.provider,
      model: options.model,
      host,
      category: "empty_response",
      durationMs: Date.now() - startedAt,
      message: "Provider response did not include advisory content.",
    });
    throw new Error(options.emptyResponseError);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(content);
  } catch {
    logFailure({
      provider: options.provider,
      model: options.model,
      host,
      category: "malformed_json",
      durationMs: Date.now() - startedAt,
      message: "Provider response content was not valid JSON.",
    });
    throw new Error(options.invalidJsonError);
  }

  const unwrapped = unwrapAdvisoryEnvelope(parsedJson);
  const stripped = dropNullValues(stripForbiddenKeys(unwrapped));
  const parsed = AIReviewOutputSchema.safeParse(stripped);
  if (!parsed.success) {
    logFailure({
      provider: options.provider,
      model: options.model,
      host,
      category: "schema_validation",
      durationMs: Date.now() - startedAt,
      message: "Provider JSON did not match AI advisory output schema.",
      schemaIssues: summarizeZodIssues(parsed.error.issues),
    });
    throw new Error("AI_OUTPUT_INVALID");
  }
  const output = sanitizeAIOutputSourceReferences(parsed.data, allowedSourceUnitIds);

  return {
    output,
    provider: options.provider,
    model: options.model,
    promptVersion: options.promptVersion,
    tokenInput: json.usage?.prompt_tokens ?? JSON.stringify(payload).length,
    tokenOutput: json.usage?.completion_tokens ?? JSON.stringify(output).length,
  };
}
