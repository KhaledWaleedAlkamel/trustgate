import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SIDEBAR = path.resolve(
  __dirname,
  "..",
  "..",
  "components",
  "layout",
  "Sidebar.tsx",
);

function text() {
  return fs.readFileSync(SIDEBAR, "utf8");
}

describe("dashboard sidebar navigation", () => {
  it("links to Home, Review, /queue, /sources, /audit", () => {
    const t = text();
    // The retrieval page is now labeled "Review" (the redundant "Reviews" list
    // item was removed). The real-review pages (/reviews/new, /reviews/[id])
    // still exist and are reachable from the dashboard / queue CTAs.
    expect(t).toMatch(/["']\/["'],\s*label:\s*["']Home["']/);
    expect(t).toMatch(/["']\/review["'],\s*label:\s*["']Review["']/);
    expect(t).toMatch(/["']\/queue["']/);
    expect(t).toMatch(/["']\/sources["']/);
    expect(t).toMatch(/["']\/audit["']/);
    // the redundant "Reviews" list item was removed from the workspace
    expect(t).not.toMatch(/["']\/reviews["']/);
  });
});
