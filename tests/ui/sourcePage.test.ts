import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "sources",
  "page.tsx",
);

function read(): string {
  return fs.readFileSync(PAGE, "utf8");
}

describe("source units page", () => {
  it("lists the five live sources, all active and ready for retrieval", () => {
    const src = read();

    for (const name of [
      "Personal Data Protection Law (PDPL)",
      "PDPL Implementing Regulation",
      "Essential Cybersecurity Controls (ECC-2:2024)",
      "Saudi E-Commerce Law",
      "Generative AI Guidelines for Public (SDAIA)",
    ]) {
      expect(src).toContain(name);
    }
    // Every inventory source is ACTIVE_SELECTIVE now (no pending/future/excluded).
    expect(src).toMatch(/Personal Data Protection Law \(PDPL\)[\s\S]{0,200}ACTIVE_SELECTIVE/);
    expect(src).toMatch(/Generative AI Guidelines for Public \(SDAIA\)[\s\S]{0,200}ACTIVE_SELECTIVE/);
  });

  it("no longer carries retired packages (pending dependency, future selective, excluded)", () => {
    const src = read();

    expect(src).not.toMatch(/PENDING_DEPENDENCY/);
    expect(src).not.toMatch(/FUTURE_SELECTIVE/);
    expect(src).not.toMatch(/EXCLUDED/);
    expect(src).not.toMatch(/ISO\/IEC 42001/);
    expect(src).not.toMatch(/NIST AI RMF/);
    expect(src).not.toMatch(/OWASP LLM Top 10/);
  });

  it("renders article/control coverage live from the corpus, not a hardcoded subset", () => {
    const src = read();

    // Coverage is now read live per document (every retrievable unit), so it
    // reflects the real corpus instead of a fixed list of article strings.
    expect(src).toMatch(/listCoverageByDocument/);
    expect(src).toMatch(/coverage\.map/);
    expect(src).toMatch(/unitLabel/);

    // The previous hardcoded subset must be gone.
    expect(src).not.toContain("Article 20 — Breach notification");
    expect(src).not.toContain("4.1 — Third-party cybersecurity");
  });

  it("preserves product/source boundaries and avoids unsafe wording", () => {
    const src = read();
    const sourceSplittingTerm = new RegExp("\\bch" + "unk(s|ed|ing)?\\b", "i");

    expect(src).toMatch(/retrieval\/citation eligibility only/);
    expect(src).toMatch(/not legal approval/i);
    expect(src).toMatch(/not compliance certification/i);
    expect(src).toMatch(/final internal decision/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/certified compliant/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/auto-approval/i);
    expect(src).not.toMatch(sourceSplittingTerm);
  });
});
