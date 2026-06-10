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
});
