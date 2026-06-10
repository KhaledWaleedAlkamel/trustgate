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
  it("links to /reviews, /reviews/new, /queue, /sources, /audit", () => {
    const t = text();
    expect(t).toMatch(/["']\/reviews["']/);
    expect(t).toMatch(/["']\/reviews\/new["']/);
    expect(t).toMatch(/["']\/queue["']/);
    expect(t).toMatch(/["']\/sources["']/);
    expect(t).toMatch(/["']\/audit["']/);
  });
});
