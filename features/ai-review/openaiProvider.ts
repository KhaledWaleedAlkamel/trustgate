import type { AIProvider, AIProviderInput, AIProviderResult } from "./types";
import {
  AI_ADVISORY_SYSTEM_PROMPT,
  runChatCompletionAdvisoryProvider,
  sanitizeAIOutputSourceReferences,
} from "./chatCompletionProvider";

export const OPENAI_PROVIDER_PROMPT_VERSION = "openai-advisory-v1";
export const OPENAI_SYSTEM_PROMPT = AI_ADVISORY_SYSTEM_PROMPT;

interface OpenAIProviderOptions {
  apiKey?: string;
  model?: string;
  fetcher?: typeof fetch;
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
    return runChatCompletionAdvisoryProvider(input, {
      provider: "openai",
      apiKey: this.apiKey,
      model: this.model,
      endpoint: "https://api.openai.com/v1/chat/completions",
      promptVersion: OPENAI_PROVIDER_PROMPT_VERSION,
      requestFailedError: "OPENAI_PROVIDER_REQUEST_FAILED",
      emptyResponseError: "OPENAI_PROVIDER_EMPTY_RESPONSE",
      invalidJsonError: "OPENAI_PROVIDER_INVALID_JSON",
      fetcher: this.fetcher,
    });
  }
}

export { sanitizeAIOutputSourceReferences };
