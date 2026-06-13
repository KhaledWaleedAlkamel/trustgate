import { AIReviewOutputSchema, type AIReviewOutput } from "./schemas";
import type { AIProvider, AIProviderInput, AIProviderResult } from "./types";

export const OPENAI_PROVIDER_PROMPT_VERSION = "openai-advisory-v1";

export const OPENAI_SYSTEM_PROMPT = [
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

interface OpenAIProviderOptions {
  apiKey?: string;
  model?: string;
  fetcher?: typeof fetch;
}

interface OpenAIChatResponse {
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

export class OpenAIAdvisoryProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetcher: typeof fetch;

  constructor(options: OpenAIProviderOptions) {
    if (!options.apiKey) {
      throw new Error("OPENAI_API_KEY_REQUIRED");
    }
    this.apiKey = options.apiKey;
    this.model = options.model ?? "gpt-4o-mini";
    this.fetcher = options.fetcher ?? fetch;
  }

  async run(input: AIProviderInput): Promise<AIProviderResult> {
    if (!input.inputText.trim()) {
      throw new Error("AI_REVIEW_INPUT_EMPTY");
    }

    const allowedSourceUnitIds = new Set(
      input.approvedSourceUnits.map((unit) => unit.sourceUnitId),
    );
    const payload = buildProviderPayload(input);
    const body = {
      model: this.model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: OPENAI_SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(payload) },
      ],
    };

    const response = await this.fetcher("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error("OPENAI_PROVIDER_REQUEST_FAILED");
    }

    const json = (await response.json()) as OpenAIChatResponse;
    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OPENAI_PROVIDER_EMPTY_RESPONSE");
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      throw new Error("OPENAI_PROVIDER_INVALID_JSON");
    }

    const stripped = stripForbiddenKeys(parsedJson);
    const parsed = AIReviewOutputSchema.safeParse(stripped);
    if (!parsed.success) {
      throw new Error("AI_OUTPUT_INVALID");
    }
    const output = sanitizeAIOutputSourceReferences(
      parsed.data,
      allowedSourceUnitIds,
    );

    return {
      output,
      model: this.model,
      promptVersion: OPENAI_PROVIDER_PROMPT_VERSION,
      tokenInput: json.usage?.prompt_tokens ?? JSON.stringify(payload).length,
      tokenOutput:
        json.usage?.completion_tokens ?? JSON.stringify(output).length,
    };
  }
}
