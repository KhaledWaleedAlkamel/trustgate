import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const SCAN_DIRS = ["app", "components", "lib", "prisma"];
const SKIP = new Set(["node_modules", ".next", "dist", ".git"]);

// Banned model / type / class names. Law-firm-first abstractions we explicitly avoid.
// We match declarations only (Prisma `model X`, TS `class|interface|type X`) to avoid
// false positives on words like "switch case".
const BANNED = ["Matter", "Case", "LegalCase"] as const;
const DECL_RE = new RegExp(
  String.raw`\b(model|class|interface|type)\s+(${BANNED.join("|")})\b`,
);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|tsx|prisma)$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("banned terms / law-firm models", () => {
  it("no model, class, interface, or type is named Matter, Case, or LegalCase", () => {
    const offenders: string[] = [];
    for (const dir of SCAN_DIRS) {
      const abs = path.join(ROOT, dir);
      if (!fs.existsSync(abs)) continue;
      for (const file of walk(abs)) {
        const text = fs.readFileSync(file, "utf8");
        if (DECL_RE.test(text)) offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
