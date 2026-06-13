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
  "Return only JSON matching the requested structured advisory output.",
].join("\n");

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
  const diagnosticLogger =
    options.diagnosticLogger ?? defaultAIProviderDiagnosticLogger;
  const startedAt = Date.now();
  const host = endpointHost(options.endpoint);
  const logFailure = (
    diagnostic: Parameters<AIProviderDiagnosticLogger>[0],
  ) => diagnosticLogger(diagnostic);
  const allowedSourceUnitIds = new Set(
    input.approvedSourceUnits.map((unit) => unit.sourceUnitId),
  );
  const payload = buildProviderPayload(input);
  const body = {
    model: options.model,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: AI_ADVISORY_SYSTEM_PROMPT },
      { role: "user", content: JSON.stringify(payload) },
    ],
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

  const stripped = stripForbiddenKeys(parsedJson);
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
  const output = sanitizeAIOutputSourceReferences(
    parsed.data,
    allowedSourceUnitIds,
  );

  return {
    output,
    provider: options.provider,
    model: options.model,
    promptVersion: options.promptVersion,
    tokenInput: json.usage?.prompt_tokens ?? JSON.stringify(payload).length,
    tokenOutput:
      json.usage?.completion_tokens ?? JSON.stringify(output).length,
  };
}
