import type { ZodIssue } from "zod";

export interface AIProviderDiagnostic {
  provider: "openai" | "deepseek";
  model: string;
  host: string | null;
  statusCode?: number;
  category:
    | "network_error"
    | "http_error"
    | "empty_response"
    | "malformed_json"
    | "schema_validation";
  durationMs: number;
  message: string;
  schemaIssues?: string[];
}

export type AIProviderDiagnosticLogger = (
  diagnostic: AIProviderDiagnostic,
) => void;

export function endpointHost(endpoint: string): string | null {
  try {
    return new URL(endpoint).host;
  } catch {
    return null;
  }
}

export function summarizeZodIssues(issues: ZodIssue[]): string[] {
  return issues.slice(0, 5).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}

export const defaultAIProviderDiagnosticLogger: AIProviderDiagnosticLogger = (
  diagnostic,
) => {
  console.error("[trust-gate:ai-provider]", diagnostic);
};
