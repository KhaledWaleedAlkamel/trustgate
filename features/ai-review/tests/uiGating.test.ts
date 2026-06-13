import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  "app",
  "(dashboard)",
  "reviews",
  "[id]",
  "page.tsx",
);

describe("review detail page — AI review button gating", () => {
  it("only renders the AI review form when status === READY_FOR_REVIEW", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    // Locate the JSX usage (action={runAIReviewAction}), not the import line.
    const idx = src.indexOf("action={runAIReviewAction");
    expect(idx).toBeGreaterThan(0);
    const before = src.slice(Math.max(0, idx - 900), idx);
    expect(before).toMatch(/status\s*===\s*["']READY_FOR_REVIEW["']/);
  });

  it("renders a separate supplemental AI advisory output section", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    expect(src).toMatch(/AI advisory output/);
    expect(src).toMatch(/aiAdvisory\.providerLabel/);
    expect(src).toMatch(/aiAdvisory\.promptRun\.model/);
    expect(src).toMatch(/Supplemental advisory findings/);
  });

  it("does not render raw provider sourceReferences directly", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    expect(src).not.toMatch(/sourceReferences/);
    expect(src).not.toMatch(/finalDecision returned by provider/i);
  });
});
