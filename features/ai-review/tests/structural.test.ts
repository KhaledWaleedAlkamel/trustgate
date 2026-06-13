import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(__dirname, "..");
const MODEL_SDK_IMPORT =
  /from\s+["'](?:openai|anthropic|deepseek|@ai-sdk|@google\/generative)["']/i;

function read(name: string) {
  return fs.readFileSync(path.join(DIR, name), "utf8");
}

function listCodeFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listCodeFiles(fullPath));
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
      out.push(fullPath);
    }
  }
  return out;
}

describe("ai-review feature — structural guarantees", () => {
  it("service.ts has no external model SDK imports and no fetch()", () => {
    const src = read("service.ts");
    expect(src).not.toMatch(MODEL_SDK_IMPORT);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("provider.ts and mockProvider.ts have no external model SDK imports and no fetch()", () => {
    for (const name of ["provider.ts", "mockProvider.ts"]) {
      const src = read(name);
      expect(src).not.toMatch(MODEL_SDK_IMPORT);
      expect(src).not.toMatch(/\bfetch\s*\(/);
    }
  });

  it("openaiProvider.ts is server-side adapter code with no model SDK import", () => {
    const src = read("openaiProvider.ts");
    expect(src).not.toMatch(/["']use client["']/);
    expect(src).not.toMatch(MODEL_SDK_IMPORT);
    expect(src).toMatch(/\bfetcher\b/);
  });

  it("deepseekProvider.ts is server-side adapter code with no model SDK import", () => {
    const src = read("deepseekProvider.ts");
    expect(src).not.toMatch(/["']use client["']/);
    expect(src).not.toMatch(MODEL_SDK_IMPORT);
    expect(src).toMatch(/\bfetcher\b/);
  });

  it("chatCompletionProvider.ts is shared server-side adapter code with no model SDK import", () => {
    const src = read("chatCompletionProvider.ts");
    expect(src).not.toMatch(/["']use client["']/);
    expect(src).not.toMatch(MODEL_SDK_IMPORT);
    expect(src).toMatch(/\bfetcher\b/);
  });

  it("does not expose provider API keys from app or component code", () => {
    const root = path.resolve(__dirname, "../../..");
    for (const dir of ["app", "components"]) {
      const files = listCodeFiles(path.join(root, dir));
      for (const filePath of files) {
        expect(fs.readFileSync(filePath, "utf8")).not.toContain("OPENAI_API_KEY");
        expect(fs.readFileSync(filePath, "utf8")).not.toContain("DEEPSEEK_API_KEY");
      }
    }
  });
});
