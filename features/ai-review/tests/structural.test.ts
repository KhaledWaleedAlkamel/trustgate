import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(__dirname, "..");

function read(name: string) {
  return fs.readFileSync(path.join(DIR, name), "utf8");
}

describe("ai-review feature — structural guarantees", () => {
  it("service.ts has no external model SDK imports and no fetch()", () => {
    const src = read("service.ts");
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("provider.ts and mockProvider.ts have no external model SDK imports and no fetch()", () => {
    for (const name of ["provider.ts", "mockProvider.ts"]) {
      const src = read(name);
      expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
      expect(src).not.toMatch(/\bfetch\s*\(/);
    }
  });
});
