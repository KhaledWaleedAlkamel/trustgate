// Structural guarantees for the live citation attachment path.
//
// After Source Retrieval v2 the attachment module must:
//   - no longer call sourcesService.retrieveForCategory
//   - depend on the new CitationRetrievalService (citationRetrieval) instead
//   - introduce no AI provider import and no network call

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(__dirname, "..");

function read(name: string): string {
  return fs.readFileSync(path.join(DIR, name), "utf8");
}

describe("citations/attachmentService — structural guarantees", () => {
  it("does not call sourcesService.retrieveForCategory", () => {
    const src = read("attachmentService.ts");
    expect(src).not.toMatch(/retrieveForCategory/);
    expect(src).not.toMatch(/@\/features\/sources\/service/);
  });

  it("uses the org-scoped CitationRetrievalService from citationRetrieval", () => {
    const src = read("attachmentService.ts");
    expect(src).toMatch(/citationRetrieval/);
    expect(src).toMatch(/retrieveCitationsForFinding/);
  });

  it("introduces no AI provider import and no fetch() call", () => {
    const src = read("attachmentService.ts");
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/@\/features\/ai-review/);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });
});
