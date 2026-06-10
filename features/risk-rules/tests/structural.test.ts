import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(__dirname, "..");

function read(name: string) {
  return fs.readFileSync(path.join(DIR, name), "utf8");
}

describe("risk-rules feature — structural guarantees", () => {
  it("service.ts is pure: no Prisma, no fetch, no AI SDK imports", () => {
    const src = read("service.ts");
    expect(src).not.toMatch(/@prisma\/client/);
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toMatch(/openai|anthropic/i);
  });

  it("rules.ts contains no PromptRun, no external HTTP", () => {
    const src = read("rules.ts");
    expect(src).not.toMatch(/PromptRun/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });
});
