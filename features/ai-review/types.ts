import type { AIReviewOutput } from "./schemas";

export type { AIReviewOutput };

export interface AIProviderRuleFinding {
  category: string;
  severity: string;
  title: string;
  explanation: string;
}

export interface AIProviderInput {
  reviewRequestId: string;
  inputText: string;
  mode: string;
  audience?: string | null;
  ruleFindings: AIProviderRuleFinding[];
}

export interface AIProviderResult {
  output: unknown;
  model: string;
  promptVersion: string;
  tokenInput: number;
  tokenOutput: number;
}

export interface AIProvider {
  run(input: AIProviderInput): Promise<AIProviderResult>;
}
