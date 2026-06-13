import { describe, expect, it, vi } from "vitest";
import {
  defaultAIProviderDiagnosticLogger,
  endpointHost,
  summarizeZodIssues,
} from "../diagnostics";

describe("AI provider diagnostics", () => {
  it("extracts endpoint host without preserving path or query", () => {
    expect(endpointHost("https://api.deepseek.com/v1/chat/completions?x=1")).toBe(
      "api.deepseek.com",
    );
  });

  it("falls back to null for invalid endpoint URLs", () => {
    expect(endpointHost("not a url")).toBeNull();
  });

  it("logs only the structured sanitized diagnostic object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    defaultAIProviderDiagnosticLogger({
      provider: "deepseek",
      model: "deepseek-chat",
      host: "api.deepseek.com",
      statusCode: 402,
      category: "http_error",
      durationMs: 123,
      message: "Provider returned a non-success HTTP status.",
    });

    expect(spy).toHaveBeenCalledWith(
      "[trust-gate:ai-provider]",
      expect.objectContaining({
        provider: "deepseek",
        model: "deepseek-chat",
        host: "api.deepseek.com",
        statusCode: 402,
      }),
    );
    expect(JSON.stringify(spy.mock.calls)).not.toMatch(
      /Authorization|API_KEY|RAW SUBMITTED REVIEW TEXT|RAW SOURCE TEXT|secret/i,
    );
    spy.mockRestore();
  });

  it("summarizes schema issues without dumping payloads", () => {
    const issues = summarizeZodIssues([
      {
        code: "invalid_type",
        expected: "string",
        received: "number",
        path: ["executiveSummary"],
        message: "Expected string, received number",
      },
    ]);
    expect(issues).toEqual([
      "executiveSummary: Expected string, received number",
    ]);
  });
});
