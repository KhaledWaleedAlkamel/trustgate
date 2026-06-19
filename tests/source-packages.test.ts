import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const DOCS = path.resolve(__dirname, "..", "docs");
const SOURCE_PACKAGES = path.join(DOCS, "source_packages");
const SOURCE_INVENTORY = path.join(DOCS, "SOURCE_INVENTORY.md");

interface SourcePackageSpec {
  fileName: string;
  sourceFamily: string;
  titlePattern: RegExp;
  authorityLevel: string;
  plannedTreatment: string;
}

const PACKAGE_SPECS: SourcePackageSpec[] = [
  {
    fileName: "PDPL_IMPLEMENTING_REGULATION_SOURCE_PACKAGE.md",
    sourceFamily: "KSA_PDPL_REGULATIONS",
    titlePattern: /PDPL Implementing Regulation/i,
    authorityLevel: "OFFICIAL_KSA_REGULATION",
    plannedTreatment: "PENDING_DEPENDENCY",
  },
  {
    fileName: "KSA_MOC_TRADERS_GUIDE_SOURCE_PACKAGE.md",
    sourceFamily: "KSA_MOC_TRADERS_GUIDE",
    titlePattern: /Trader'?s Guide/i,
    authorityLevel: "REFERENCE_ONLY",
    plannedTreatment: "REFERENCE_ONLY",
  },
  {
    fileName: "NIST_AI_RMF_SOURCE_PACKAGE.md",
    sourceFamily: "NIST_AI_RMF",
    titlePattern: /AI Risk Management Framework|AI RMF/i,
    authorityLevel: "INTERNATIONAL_GUIDANCE",
    plannedTreatment: "FUTURE_SELECTIVE",
  },
  {
    fileName: "OWASP_LLM_TOP_10_SOURCE_PACKAGE.md",
    sourceFamily: "OWASP_LLM_TOP_10",
    titlePattern: /OWASP Top 10.*Large Language Model|LLM/i,
    authorityLevel: "INTERNATIONAL_GUIDANCE",
    plannedTreatment: "FUTURE_SELECTIVE",
  },
];

function readDoc(relativePath: string): string {
  return fs.readFileSync(path.join(DOCS, relativePath), "utf8");
}

function readPackage(spec: SourcePackageSpec): string {
  return fs.readFileSync(path.join(SOURCE_PACKAGES, spec.fileName), "utf8");
}

function frontMatterBeforeFinalCheck(text: string): string {
  return text.split(/### 10\. Final consistency check/i)[0];
}

describe("normalized source package docs", () => {
  it.each(PACKAGE_SPECS)(
    "$fileName includes required normalized status and metadata",
    (spec) => {
      const text = readPackage(spec);

      expect(text).toContain("Status: Normalized source-analysis package");
      expect(text).toContain("Not yet implemented");
      expect(text).toContain("Not production eligible");
      expect(text).toContain("Source custody/version verification pending");

      expect(text).toContain(`**source_family:** ${spec.sourceFamily}`);
      expect(text).toMatch(spec.titlePattern);
      expect(text).toContain(`**authority_level:** ${spec.authorityLevel}`);
      expect(text).toContain(`**planned_treatment:** ${spec.plannedTreatment}`);
      expect(text).toMatch(/\*\*production_eligible:\*\* false/);
      expect(text).toMatch(/### 9\. Implementation recommendation/i);
      expect(text).toMatch(/### 10\. Final consistency check/i);
    },
  );

  it.each(PACKAGE_SPECS)(
    "$fileName does not contain unsafe affirmative source claims",
    (spec) => {
      const text = readPackage(spec);
      const beforeFinalCheck = frontMatterBeforeFinalCheck(text);

      expect(text).not.toMatch(/provides legal advice|legal advice is provided/i);
      expect(text).not.toMatch(/certifies compliance|compliance certification is provided/i);
      expect(text).not.toMatch(/auto[-\s]?approval is enabled|automatically approves/i);
      expect(beforeFinalCheck).not.toMatch(/\bchunk\b/i);
      expect(text).toMatch(/No use of (?:the word )?[“"`']?chunk[”"`']?: Verified/i);
    },
  );

  it("keeps the MoC Trader's Guide package reference-only and ineligible for citations", () => {
    const text = readDoc(
      "source_packages/KSA_MOC_TRADERS_GUIDE_SOURCE_PACKAGE.md",
    );

    expect(text).toContain("**planned_treatment:** REFERENCE_ONLY");
    expect(text).not.toMatch(/\*\*citation_eligible:\*\* true/);
    expect(text.match(/\*\*citation_eligible:\*\* false/g)?.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/\*\*should_be_primary_citation:\*\* true/);
    expect(text.match(/\*\*should_be_primary_citation:\*\* false/g)?.length).toBeGreaterThan(0);
    expect(text).toMatch(/should not be cited as primary authority/i);
  });

  it.each([
    "source_packages/NIST_AI_RMF_SOURCE_PACKAGE.md",
    "source_packages/OWASP_LLM_TOP_10_SOURCE_PACKAGE.md",
  ])("%s remains future-selective and not production eligible", (relativePath) => {
    const text = readDoc(relativePath);

    expect(text).toContain("**planned_treatment:** FUTURE_SELECTIVE");
    expect(text).not.toMatch(/\*\*production_eligible:\*\* true/);
    expect(text.match(/\*\*production_eligible:\*\* false/g)?.length).toBeGreaterThan(0);
    expect(text).toMatch(/does not prove KSA legal or regulatory compliance/i);
  });

  it("keeps the PDPL Implementing Regulation as pending dependency context", () => {
    const text = readDoc(
      "source_packages/PDPL_IMPLEMENTING_REGULATION_SOURCE_PACKAGE.md",
    );

    expect(text).toContain("**planned_treatment:** PENDING_DEPENDENCY");
    expect(text).toMatch(/requires_exact_location_verification:\*\* true/i);
    expect(text).toMatch(/Arabic.*binding.*verification/i);
    expect(text).toMatch(/supporting dependency|supporting context/i);
    expect(text).toMatch(/rather than replace|not.*standalone replacement/i);
  });
});

describe("docs/SOURCE_INVENTORY.md source status table", () => {
  it("lists the five live ingested sources as ACTIVE and live for retrieval", () => {
    const text = fs.readFileSync(SOURCE_INVENTORY, "utf8");

    expect(text).toMatch(/Personal Data Protection Law \(PDPL\)[\s\S]{0,120}`ACTIVE_SELECTIVE`[\s\S]{0,80}live for retrieval/i);
    expect(text).toMatch(/PDPL Implementing Regulation[\s\S]{0,120}`ACTIVE_SELECTIVE`[\s\S]{0,80}live for retrieval/i);
    expect(text).toMatch(/Saudi E-Commerce Law[\s\S]{0,120}`ACTIVE_SELECTIVE`[\s\S]{0,80}live for retrieval/i);
    expect(text).toMatch(/Essential Cybersecurity Controls \(ECC-2:2024\)[\s\S]{0,120}`ACTIVE_SELECTIVE`[\s\S]{0,80}live for retrieval/i);
    expect(text).toMatch(/Generative AI Guidelines for Public \(SDAIA\)[\s\S]{0,120}`ACTIVE_SELECTIVE`[\s\S]{0,80}live for retrieval/i);

    // The new SDAIA GenAI doc and its sourceKey are present.
    expect(text).toContain("sa-genai-guidelines");
    // The Implementing Regulation is no longer marked pending dependency anywhere
    // in the live inventory — it is ingested and active.
    expect(text).not.toMatch(/PENDING_DEPENDENCY/);
  });

  it("keeps NIST/OWASP/MoC/ISO documented as out-of-scope future/excluded candidates", () => {
    const text = fs.readFileSync(SOURCE_INVENTORY, "utf8");

    expect(text).toMatch(/Out-of-scope \/ future candidates/i);
    expect(text).toMatch(/MoC[\s\S]{0,80}(Trader.?s Guide|advertising|misleading-advertising)[\s\S]{0,120}`REFERENCE_ONLY`[\s\S]{0,120}citation_eligible=false[\s\S]{0,80}production_eligible=false/i);
    expect(text).toMatch(/NIST AI RMF[\s\S]{0,120}`FUTURE_SELECTIVE`[\s\S]{0,80}Source package ready[\s\S]{0,80}not implemented[\s\S]{0,80}production_eligible=false/i);
    expect(text).toMatch(/OWASP LLM Top 10[\s\S]{0,120}`FUTURE_SELECTIVE`[\s\S]{0,80}Source package ready[\s\S]{0,80}not implemented[\s\S]{0,80}production_eligible=false/i);
    expect(text).toMatch(/ISO\/IEC 42001[\s\S]{0,120}`EXCLUDED`/i);

    expect(text).toMatch(/OWASP and NIST are non-binding international guidance/i);
    expect(text).toMatch(/Source\s+approval means retrieval\/citation eligibility only/i);
    expect(text).toMatch(/human reviewer records the\s+final internal decision/i);
    expect(text).toMatch(/does not provide\s+legal advice or compliance certification/i);
  });
});
