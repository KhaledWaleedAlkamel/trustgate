import type { AIProvider, AIProviderInput, AIProviderResult } from "./types";
import type { AIProviderDiagnosticLogger } from "./diagnostics";
import {
  AI_ADVISORY_SYSTEM_PROMPT,
  runChatCompletionAdvisoryProvider,
} from "./chatCompletionProvider";

export const DEEPSEEK_PROVIDER_PROMPT_VERSION = "deepseek-advisory-v1";
export const DEEPSEEK_SYSTEM_PROMPT = AI_ADVISORY_SYSTEM_PROMPT;

interface DeepSeekProviderOptions {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  fetcher?: typeof fetch;
  diagnosticLogger?: AIProviderDiagnosticLogger;
}

function chatCompletionsEndpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

export class DeepSeekAdvisoryProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;
  private readonly diagnosticLogger?: AIProviderDiagnosticLogger;

  constructor(options: DeepSeekProviderOptions) {
    if (!options.apiKey) {
      throw new Error("DEEPSEEK_API_KEY_REQUIRED");
    }
    this.apiKey = options.apiKey;
    this.model = options.model ?? "deepseek-chat";
    this.baseUrl = options.baseUrl ?? "https://api.deepseek.com";
    this.fetcher = options.fetcher ?? fetch;
    this.diagnosticLogger = options.diagnosticLogger;
  }

  async run(input: AIProviderInput): Promise<AIProviderResult> {
    return runChatCompletionAdvisoryProvider(input, {
      provider: "deepseek",
      apiKey: this.apiKey,
      model: this.model,
      endpoint: chatCompletionsEndpoint(this.baseUrl),
      promptVersion: DEEPSEEK_PROVIDER_PROMPT_VERSION,
      requestFailedError: "DEEPSEEK_PROVIDER_REQUEST_FAILED",
      emptyResponseError: "DEEPSEEK_PROVIDER_EMPTY_RESPONSE",
      invalidJsonError: "DEEPSEEK_PROVIDER_INVALID_JSON",
      fetcher: this.fetcher,
      diagnosticLogger: this.diagnosticLogger,
    });
  }
}
