import type { AIReviewOutput } from "./schemas";

export type { AIReviewOutput };

export interface AIProviderRuleFinding {
  category: string;
  severity: string;
  title: string;
  explanation: string;
  evidence?: string | null;
  approvedSourceUnits?: AIProviderSourceUnit[];
}

export interface AIProviderSourceUnit {
  sourceUnitId: string;
  unitKey: string;
  title: string;
  sourceName: string;
  citationLabel: string;
  text: string;
}

export interface AIProviderInput {
  reviewRequestId: string;
  inputText: string;
  mode: string;
  audience?: string | null;
  ruleFindings: AIProviderRuleFinding[];
  approvedSourceUnits: AIProviderSourceUnit[];
  // Language for the ADVISORY TEXT, following the reviewed content. "ar" makes
  // the model write every output string value in Arabic (JSON keys/enums stay
  // English). Omitted/"en" = English. See ARABIC_OUTPUT_DIRECTIVE.
  language?: "en" | "ar";
}

export interface AIProviderResult {
  output: unknown;
  provider: "mock" | "openai" | "deepseek";
  model: string;
  promptVersion: string;
  tokenInput: number;
  tokenOutput: number;
}

export interface AIProvider {
  run(input: AIProviderInput): Promise<AIProviderResult>;
}
