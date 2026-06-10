import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DOC = path.resolve(__dirname, "..", "docs", "SOURCE_INGESTION_STRATEGY.md");

function text() {
  return fs.readFileSync(DOC, "utf8");
}

describe("docs/SOURCE_INGESTION_STRATEGY.md", () => {
  it("exists", () => {
    expect(fs.existsSync(DOC)).toBe(true);
  });

  it("states no universal chunking is allowed", () => {
    expect(text()).toMatch(/no universal chunking/i);
  });

  it("says each document must have a document profile", () => {
    expect(text()).toMatch(/each document must have a document profile/i);
  });

  it("says definitions may be global context", () => {
    expect(text()).toMatch(/definitions may be global context/i);
  });

  it("says examples are illustrative, not binding", () => {
    expect(text()).toMatch(/examples are illustrative,?\s+not binding/i);
  });

  it("says dependent articles may need to be combined or retrieved together", () => {
    expect(text()).toMatch(
      /some articles may need to be combined when they only make sense together|retrieved together/i,
    );
  });

  it("says approval is retrieval/citation eligibility, not legal approval or compliance certification", () => {
    expect(text()).toMatch(
      /approval.*retrieval\/citation eligibility|not legal approval|not.*compliance certification/i,
    );
  });
});
