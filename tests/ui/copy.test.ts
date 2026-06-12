import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DASHBOARD = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "dashboard",
  "page.tsx",
);

function text() {
  return fs.readFileSync(DASHBOARD, "utf8");
}

describe("dashboard homepage copy", () => {
  it("includes advisory-only language", () => {
    expect(text()).toMatch(/advisory/i);
  });

  it("communicates that human reviewers make final decisions", () => {
    expect(text()).toMatch(/human reviewer|pending human|human review|human decision/i);
  });

  it("communicates that findings are source-grounded", () => {
    expect(text()).toMatch(
      /source-grounded|source unit|approved for retrieval|citation eligibility/i,
    );
  });

  it("references an audit trail", () => {
    expect(text()).toMatch(/audit/i);
  });

  it("does not use prohibited wording", () => {
    const t = text();
    expect(t).not.toMatch(/legally approved/i);
    expect(t).not.toMatch(/certified compliant/i);
    expect(t).not.toMatch(/legal opinion/i);
    expect(t).not.toMatch(/automatic approval/i);
  });
});
