// Structural guarantees for the reports layer.
// Banned wording + side-effect bans + no Prisma leakage into app/.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..", "..");
const REPORTS = path.resolve(__dirname, "..");
const REPORT_PAGE = path.join(
  ROOT,
  "app",
  "(dashboard)",
  "reviews",
  "[id]",
  "report",
  "page.tsx",
);
const REPORT_COMPONENT = path.join(ROOT, "components", "ui", "ReviewReport.tsx");

function read(p: string) {
  return fs.readFileSync(p, "utf8");
}

const DANGEROUS = [
  /legally approved/i,
  /\bcompliant\b/i,
  /\bcertified\b/i,
  /legal opinion/i,
  /automatic approval/i,
];
// "safe" standalone word; allows "safer", "safeguard", etc.
const SAFE_WORD = /(?<![A-Za-z])safe(?![A-Za-z])/i;
// "chunk" is banned by the source ingestion strategy.
const CHUNK_WORD = /\bchunk(s|ed|ing)?\b/i;

describe("reports — UI safety", () => {
  it("report page does not use dangerous wording or the word chunk", () => {
    const text = read(REPORT_PAGE);
    for (const re of DANGEROUS) expect(text).not.toMatch(re);
    expect(text).not.toMatch(SAFE_WORD);
    expect(text).not.toMatch(CHUNK_WORD);
  });

  it("ReviewReport component does not use dangerous wording or the word chunk", () => {
    const text = read(REPORT_COMPONENT);
    for (const re of DANGEROUS) expect(text).not.toMatch(re);
    expect(text).not.toMatch(SAFE_WORD);
    expect(text).not.toMatch(CHUNK_WORD);
  });
});

describe("reports — page layering", () => {
  it("report page does not import Prisma directly", () => {
    const text = read(REPORT_PAGE);
    expect(text).not.toMatch(/from\s+["']@prisma\/client["']/);
    expect(text).not.toMatch(/from\s+["']@\/lib\/db\/prisma["']/);
  });
});

describe("reports — service side-effect bans", () => {
  it("service must not import an AI provider or call fetch", () => {
    const text = read(path.join(REPORTS, "service.ts"));
    expect(text).not.toMatch(/@\/features\/ai-review/);
    expect(text).not.toMatch(/AIProvider|aiProvider|openai|anthropic|@ai-sdk/i);
    expect(text).not.toMatch(/\bfetch\s*\(/);
  });

  it("service must not write PromptRun, ApprovalRecord, or mutate ReviewRequest", () => {
    const text = read(path.join(REPORTS, "service.ts"));
    expect(text).not.toMatch(/PromptRun/i);
    expect(text).not.toMatch(/updateDecision/);
    expect(text).not.toMatch(/updateAnalysisOutcome/);
    expect(text).not.toMatch(/approvals\.create/);
  });

  it("actions must not reference any external send/publish/file/submit route", () => {
    const text = read(path.join(REPORTS, "actions.ts"));
    expect(text).not.toMatch(/\/(send|publish|submit|deliver|email|filing)\b/);
  });
});
