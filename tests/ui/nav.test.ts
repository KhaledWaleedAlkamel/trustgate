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
  it("links to the Review demo, /reviews, /queue, /sources, /audit", () => {
    const t = text();
    // "New review" (/reviews/new) was intentionally removed from the sidebar —
    // the Review demo at / is the primary entry. The real-review page still
    // exists and is reachable from the dashboard / intro CTAs.
    expect(t).toMatch(/["']\/["'],\s*label:\s*["']Review demo["']/);
    expect(t).toMatch(/["']\/reviews["']/);
    expect(t).toMatch(/["']\/queue["']/);
    expect(t).toMatch(/["']\/sources["']/);
    expect(t).toMatch(/["']\/audit["']/);
  });
});
