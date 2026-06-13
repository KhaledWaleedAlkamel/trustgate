// Phase 0 exposure pass — assert that the review detail page surfaces
// existing hidden intelligence. The page can't be rendered directly without
// Prisma, so these are file-content checks against the page source,
// consistent with tests/ui/copy.test.ts and tests/product-readiness.test.ts.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "reviews",
  "[id]",
  "page.tsx",
);

function pageText(): string {
  return fs.readFileSync(PAGE, "utf8");
}

describe("review detail page — hidden intelligence exposure", () => {
  it("renders AI claim confidence next to claim type and source support", () => {
    const t = pageText();
    expect(t).toMatch(/confidenceBand\(claim\.confidence\)/);
    expect(t).toMatch(/Confidence \{band\.label\}/);
    // claimType and sourceStatus must still be rendered alongside it.
    expect(t).toMatch(/humanizeEnum\(claim\.claimType\)/);
    expect(t).toMatch(/humanizeEnum\(claim\.sourceStatus\)/);
  });

  it("renders Recommendation.saferWording with the reviewer-consideration label", () => {
    const t = pageText();
    expect(t).toMatch(/rec\.saferWording \?/);
    expect(t).toMatch(/Suggested wording for reviewer consideration/);
    // It must not use approval-style framing.
    expect(t).not.toMatch(/approved wording/i);
  });

  it("renders citation quote and relevanceNote when present", () => {
    const t = pageText();
    expect(t).toMatch(/c\.quote \?/);
    expect(t).toMatch(/c\.relevanceNote \?/);
    expect(t).toMatch(/Why this source unit:/);
  });

  it("guards optional fields with truthy checks so missing values do not crash", () => {
    const t = pageText();
    // Each newly surfaced optional field is conditionally rendered.
    expect(t).toMatch(/band \? \(/);
    expect(t).toMatch(/rec\.saferWording \? \(/);
    expect(t).toMatch(/c\.quote \? \(/);
    expect(t).toMatch(/c\.relevanceNote \? \(/);
  });

  it("keeps the supplemental-vs-main framing intact", () => {
    const t = pageText();
    expect(t).toMatch(/Supplemental analysis/);
    expect(t).toMatch(/AI advisory output/);
    expect(t).toMatch(/Advisory only/);
    expect(t).toMatch(/Advisory findings/);
    expect(t).toMatch(/human reviewer|Human decision/i);
  });

  it("clarifies that source approval is retrieval/citation eligibility only", () => {
    const t = pageText();
    expect(t).toMatch(/Source approval controls retrieval and citation eligibility only|Retrieval\/citation eligibility only/);
  });

  it("does not use any banned terminology", () => {
    const t = pageText();
    expect(t).not.toMatch(/legal opinion/i);
    expect(t).not.toMatch(/certified compliant/i);
    expect(t).not.toMatch(/automatic approval/i);
    expect(t).not.toMatch(/auto-approval/i);
    expect(t).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });

  // confidenceBand is a small pure helper inside the page module. We verify
  // its shape via source-level assertions: clamping, band thresholds, and
  // null/NaN guard. This protects against regressions without requiring the
  // page module (and Prisma) to load in vitest.
  it("confidenceBand clamps and bands as documented", () => {
    const t = pageText();
    expect(t).toMatch(/typeof value !== "number" \|\| Number\.isNaN\(value\)/);
    expect(t).toMatch(/Math\.max\(0, Math\.min\(1, value\)\)/);
    expect(t).toMatch(/clamped >= 0\.75/);
    expect(t).toMatch(/clamped >= 0\.4/);
  });

  it("renders AI executiveSummary when present and guards it for legacy rows", () => {
    const t = pageText();
    expect(t).toMatch(/aiAdvisory\.promptRun\.executiveSummary \?/);
    expect(t).toMatch(/Executive summary/);
  });

  it("renders reviewer questions list when present and guards it for legacy rows", () => {
    const t = pageText();
    expect(t).toMatch(
      /aiAdvisory\.promptRun\.questionsForReviewer\.length > 0 \?/,
    );
    expect(t).toMatch(/Reviewer questions/);
    expect(t).toMatch(/questionsForReviewer\.map/);
  });

  it("renders boundary notice when present and guards it for legacy rows", () => {
    const t = pageText();
    expect(t).toMatch(/aiAdvisory\.promptRun\.boundaryNotice \?/);
    expect(t).toMatch(/Boundary notice/);
  });
});
