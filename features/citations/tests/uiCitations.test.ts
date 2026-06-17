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

describe("review detail page renders citations under findings", () => {
  it("imports citationsService and calls listForFinding", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    expect(src).toMatch(/from\s+["']@\/features\/citations\/service["']/);
    expect(src).toMatch(/citationsService\.listForFinding/);
  });

  it("renders the cited unit's policy source name and unit label", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    expect(src).toMatch(/policySource\.name/);
    expect(src).toMatch(/unit\.unitLabel/);
  });

  it("reveals the cited article's verbatim text on hover (the product's hover-citation surface)", () => {
    const src = fs.readFileSync(PAGE, "utf8");
    // The exact regulation wording must be shown — that is the whole point of
    // the citation hover (design §1: "Hovering the article number reveals that
    // article's exact text").
    expect(src).toMatch(/c\.unit\.text|unit\.text/);
    // Rendered as a hover-revealed tooltip (CSS group-hover), mirroring the
    // retrieval-demo card — not always-visible, so the list stays scannable.
    expect(src).toMatch(/group-hover:/);
    expect(src).toMatch(/verbatim/i);
  });
});
