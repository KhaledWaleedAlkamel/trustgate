import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "app");
const SKIP = new Set(["node_modules", ".next", ".git"]);

// MVP rule: no external action routes. The app must not expose paths that
// send, publish, file, submit, or commit content on the user's behalf.
const FORBIDDEN_SEGMENTS = [
  "send",
  "publish",
  "file-filing",
  "filing",
  "submit",
  "commit",
  "email",
  "deliver",
];

function collectRouteFiles(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectRouteFiles(full, files);
    else if (/^(page|route)\.(ts|tsx|js|jsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("no external action routes", () => {
  it("no page or route under app/ matches a forbidden action segment", () => {
    const routes = collectRouteFiles(APP).map((f) => path.relative(ROOT, f));
    const offenders = routes.filter((p) => {
      const segments = p.split(path.sep).map((s) => s.toLowerCase());
      return FORBIDDEN_SEGMENTS.some((bad) => segments.includes(bad));
    });
    expect(offenders).toEqual([]);
  });
});
