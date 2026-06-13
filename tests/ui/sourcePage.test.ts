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
  it("shows the required source inventory statuses", () => {
    const src = read();

    expect(src).toMatch(/PDPL[\s\S]{0,240}ACTIVE_SELECTIVE[\s\S]{0,160}partially implemented/);
    expect(src).toMatch(/PDPL Implementing Regulation[\s\S]{0,240}PENDING_DEPENDENCY[\s\S]{0,180}package ready, not implemented/);
    expect(src).toMatch(/production_eligible=false/);
    expect(src).toMatch(/Requires exact regulation location verification/);
    expect(src).toMatch(/Arabic binding verification pending/);
    expect(src).toMatch(/NCA ECC 2-2024[\s\S]{0,240}ACTIVE_SELECTIVE[\s\S]{0,160}partially implemented/);
    expect(src).toMatch(/MoC Trader's Guide \/ advertising reference[\s\S]{0,240}REFERENCE_ONLY[\s\S]{0,180}package ready \/ context only/);
    expect(src).toMatch(/citation_eligible=false/);
    expect(src).toMatch(/NIST AI RMF[\s\S]{0,240}FUTURE_SELECTIVE[\s\S]{0,180}does not prove KSA legal or regulatory compliance/);
    expect(src).toMatch(/OWASP LLM Top 10[\s\S]{0,240}FUTURE_SELECTIVE[\s\S]{0,180}does not prove KSA legal or regulatory compliance/);
  });

  it("shows ISO/IEC 42001 as excluded, licensed, and not ingested", () => {
    const src = read();

    expect(src).toMatch(/ISO\/IEC 42001[\s\S]{0,220}EXCLUDED/);
    expect(src).toMatch(/licensed standard, not ingested unless access rights are obtained/);
    expect(src).toMatch(/no source units; citation_eligible=false/);
    expect(src).toMatch(/production_eligible=false/);
  });

  it("shows selective PDPL and NCA active coverage", () => {
    const src = read();

    for (const expected of [
      "Article 5 — Consent",
      "Article 10 — Collection source / purpose limitation",
      "Article 12 — Privacy policy transparency",
      "Article 13 — Notice at collection",
      "Article 15 — Disclosure",
      "Article 19 — Security safeguards",
      "Article 20 — Breach notification",
      "Scope applicability",
      "2.2 — Identity and access management",
      "2.7 — Data/information protection",
      "2.13 — Incident and threat management",
      "4.1 — Third-party cybersecurity",
    ]) {
      expect(src).toContain(expected);
    }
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
