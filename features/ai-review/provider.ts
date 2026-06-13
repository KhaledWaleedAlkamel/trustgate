import { loadEnv } from "@/lib/env";
import { mockAIProvider } from "./mockProvider";
import { OpenAIAdvisoryProvider } from "./openaiProvider";
import type { AIProvider } from "./types";

export type AIProviderMode = "mock" | "openai";

export interface AIProviderConfig {
  mode: AIProviderMode;
  model: string | null;
}

export function getAIProviderConfig(
  source: NodeJS.ProcessEnv = process.env,
): AIProviderConfig {
  const env = loadEnv(source);
  if (env.AI_MODE === "mock") return { mode: "mock", model: null };
  return { mode: "openai", model: env.OPENAI_MODEL };
}

export function aiProviderDisplayName(config = getAIProviderConfig()): string {
  return config.mode === "openai"
    ? "OpenAI advisory provider"
    : "Mock advisory provider";
}

export function makeDefaultAIProvider(source: NodeJS.ProcessEnv = process.env) {
  const env = loadEnv(source);
  if (env.AI_MODE === "mock") return mockAIProvider;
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
