import { loadEnv } from "@/lib/env";
import { DeepSeekAdvisoryProvider } from "./deepseekProvider";
import { mockAIProvider } from "./mockProvider";
import { OpenAIAdvisoryProvider } from "./openaiProvider";
import type { AIProvider } from "./types";

export type AIProviderMode = "mock" | "openai" | "deepseek";

export interface AIProviderConfig {
  mode: AIProviderMode;
  model: string | null;
}

export function getAIProviderConfig(
  source: NodeJS.ProcessEnv = process.env,
): AIProviderConfig {
  const env = loadEnv(source);
  if (env.AI_MODE === "mock") return { mode: "mock", model: null };
  if (env.AI_MODE === "deepseek") {
    return { mode: "deepseek", model: env.DEEPSEEK_MODEL };
  }
  return { mode: "openai", model: env.OPENAI_MODEL };
}

export function aiProviderDisplayName(config = getAIProviderConfig()): string {
  if (config.mode === "openai") return "OpenAI advisory provider";
  if (config.mode === "deepseek") return "DeepSeek advisory provider";
  return "Mock advisory provider";
}

export function aiProviderDisplayNameFromRun(
  provider: string | null | undefined,
  promptVersion: string | null | undefined,
): string {
  if (provider === "openai" || promptVersion?.startsWith("openai-")) {
    return "OpenAI advisory provider";
  }
  if (provider === "deepseek" || promptVersion?.startsWith("deepseek-")) {
    return "DeepSeek advisory provider";
  }
  return "Mock advisory provider";
}

export function makeDefaultAIProvider(source: NodeJS.ProcessEnv = process.env) {
  const env = loadEnv(source);
  if (env.AI_MODE === "mock") return mockAIProvider;
  if (env.AI_MODE === "deepseek") {
    return new DeepSeekAdvisoryProvider({
      apiKey: env.DEEPSEEK_API_KEY,
      model: env.DEEPSEEK_MODEL,
      baseUrl: env.DEEPSEEK_BASE_URL,
    });
  }
  return new OpenAIAdvisoryProvider({
    apiKey: env.OPENAI_API_KEY,
    model: env.OPENAI_MODEL,
  });
}

export const defaultAIProvider: AIProvider = {
  async run(input) {
    return makeDefaultAIProvider().run(input);
  },
};
export type { AIProvider, AIProviderInput, AIProviderResult } from "./types";
