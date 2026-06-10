import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SCOPE_PATH = path.resolve(__dirname, "..", "TRUST_GATE_SCOPE.md");

describe("TRUST_GATE_SCOPE.md", () => {
  it("exists at the project root", () => {
    expect(fs.existsSync(SCOPE_PATH)).toBe(true);
  });

  it("declares ReviewRequest as the central object", () => {
    const text = fs.readFileSync(SCOPE_PATH, "utf8");
    expect(text).toMatch(/ReviewRequest as the central object/i);
  });

  it("forbids automatic external actions", () => {
    const text = fs.readFileSync(SCOPE_PATH, "utf8");
    expect(text).toMatch(/automatic email sending/i);
    expect(text).toMatch(/automatic publishing/i);
  });
});
