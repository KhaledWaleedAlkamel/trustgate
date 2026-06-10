// Structural guarantees for the approvals layer. Enforce safe wording and
// the rule that decisions live behind a role gate, not just hidden in the UI.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..", "..");
const APP = path.join(ROOT, "app");
const APPROVALS = path.resolve(__dirname, "..");

function read(p: string) {
  return fs.readFileSync(p, "utf8");
}

function walk(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("approvals — UI safety", () => {
  // Words explicitly forbidden by the Step 8 brief. We check casing-insensitive
  // against every page/component, but allow them inside comments that explicitly
  // call them out as banned (e.g. this file).
  const DANGEROUS = [
    /legally approved/i,
    /\bcompliant\b/i,
    /\bcertified\b/i,
    /legal opinion/i,
    /automatic approval/i,
  ];

  // "safe" appears in common identifiers like "safer wording" or "safeguard";
  // we ban the standalone word in user-visible copy.
  const SAFE_WORD = /(?<![A-Za-z])safe(?![A-Za-z])/i;

  // Files that audit/discuss the banned vocabulary itself are allowed to mention it.
  const ALLOW_LIST = new Set(
    [
      path.join(ROOT, "tests", "ui", "copy.test.ts"),
      path.join(APPROVALS, "tests", "structural.test.ts"),
      path.join(ROOT, "TRUST_GATE_SCOPE.md"),
      path.join(ROOT, "features", "approvals", "types.ts"),
      // BoundaryNotice negates these phrases ("does not certify compliance,
      // does not provide a legal opinion"). It is allowed to mention them.
      path.join(ROOT, "components", "ui", "BoundaryNotice.tsx"),
    ].map((p) => path.normalize(p)),
  );

  it("queue page does not use dangerous wording", () => {
    const file = path.join(APP, "(dashboard)", "queue", "page.tsx");
    const text = read(file);
    for (const re of DANGEROUS) expect(text).not.toMatch(re);
    expect(text).not.toMatch(SAFE_WORD);
  });

  it("review detail page does not use dangerous wording", () => {
    const file = path.join(APP, "(dashboard)", "reviews", "[id]", "page.tsx");
    const text = read(file);
    for (const re of DANGEROUS) expect(text).not.toMatch(re);
    expect(text).not.toMatch(SAFE_WORD);
  });

  it("no user-facing component or page contains the banned phrases", () => {
    const offenders: string[] = [];
    for (const file of [...walk(APP), ...walk(path.join(ROOT, "components"))]) {
      const norm = path.normalize(file);
      if (ALLOW_LIST.has(norm)) continue;
      const text = read(file);
      for (const re of DANGEROUS) {
        if (re.test(text)) offenders.push(`${path.relative(ROOT, file)} :: ${re}`);
      }
      if (SAFE_WORD.test(text)) offenders.push(`${path.relative(ROOT, file)} :: SAFE_WORD`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("approvals — server-side authorization", () => {
  it("service enforces role allowlist for recording a decision", () => {
    const src = read(path.join(APPROVALS, "service.ts"));
    expect(src).toMatch(/assertRole/);
    expect(src).toMatch(/REVIEWER/);
    expect(src).toMatch(/ADMIN/);
  });

  it("actions call the service (no inline business logic)", () => {
    const src = read(path.join(APPROVALS, "actions.ts"));
    expect(src).toMatch(/approvalsService/);
    expect(src).toMatch(/recordDecision/);
  });

  it("review detail page renders the decision form only behind a reviewer/admin role check", () => {
    const file = path.join(APP, "(dashboard)", "reviews", "[id]", "page.tsx");
    const text = read(file);
    // The page must gate the form on role, not just on status.
    expect(text).toMatch(/REVIEWER/);
    expect(text).toMatch(/ADMIN/);
  });

  it("review detail page keeps findings and citations visible before/near the form", () => {
    const file = path.join(APP, "(dashboard)", "reviews", "[id]", "page.tsx");
    const text = read(file);
    expect(text).toMatch(/findings/i);
    expect(text).toMatch(/citation/i);
  });
});

describe("approvals — no side-effect leakage", () => {
  it("service must not import the AI provider or call out to it", () => {
    const src = read(path.join(APPROVALS, "service.ts"));
    expect(src).not.toMatch(/@\/features\/ai-review/);
    expect(src).not.toMatch(/AIProvider|aiProvider|openai|anthropic|@ai-sdk/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("service must not write PromptRun rows", () => {
    const src = read(path.join(APPROVALS, "service.ts"));
    expect(src).not.toMatch(/PromptRun/i);
  });

  it("actions must not reference any external send/publish/file route", () => {
    const src = read(path.join(APPROVALS, "actions.ts"));
    expect(src).not.toMatch(/\/(send|publish|submit|deliver|email|filing)\b/);
  });
});
