import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const REVIEWS_DIR = path.resolve(__dirname, "..");

function readFeatureSource(filename: string): string {
  return fs.readFileSync(path.join(REVIEWS_DIR, filename), "utf8");
}

describe("reviews feature — structural guarantees", () => {
  it("service.ts does not reference PromptRun (no AI side-effect in Step 4)", () => {
    const src = readFeatureSource("service.ts");
    expect(src).not.toMatch(/PromptRun/i);
    expect(src).not.toMatch(/promptRun/);
  });

  it("repository.ts does not reference PromptRun", () => {
    const src = readFeatureSource("repository.ts");
    expect(src).not.toMatch(/PromptRun/i);
  });

  it("actions.ts does not reference PromptRun", () => {
    const src = readFeatureSource("actions.ts");
    expect(src).not.toMatch(/PromptRun/i);
  });

  it("repository.ts contains the create/list/find methods", () => {
    const src = readFeatureSource("repository.ts");
    expect(src).toMatch(/create\s*\(/);
    expect(src).toMatch(/listByOrg/);
    expect(src).toMatch(/findByIdInOrg/);
  });
});
