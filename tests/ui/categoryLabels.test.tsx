// Review detail polish v1 — human-readable category labels.
// Internal enum values stay unchanged; only the rendered surface uses labels.

import { describe, it, expect, beforeEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import {
  RISK_CATEGORY_LABEL,
  riskCategoryLabel,
} from "@/components/ui/categoryLabels";
import { ReviewReport } from "@/components/ui/ReviewReport";
import type { ReviewReport as ReviewReportType } from "@/features/reports/types";

const ENUM_TO_LABEL: Record<string, RegExp> = {
  MISLEADING_CLAIM: /Misleading claim/,
  AI_HALLUCINATION: /AI source-grounding issue/,
  COMMERCIAL: /Commercial commitment/,
  PRIVACY_CONFIDENTIALITY: /Privacy \/ confidentiality/,
  LEGAL: /Legal pre-review/,
  REGULATORY_COMPLIANCE: /Regulatory issue/,
  REPUTATION_CULTURAL: /Reputation \/ cultural risk/,
};

describe("riskCategoryLabel", () => {
  it.each(Object.keys(ENUM_TO_LABEL))(
    "maps %s to a human-readable label",
    (cat) => {
      expect(riskCategoryLabel(cat)).toMatch(ENUM_TO_LABEL[cat]);
    },
  );

  it("returns the input string for unknown categories (no throw)", () => {
    expect(riskCategoryLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("covers every value in the seven-category enum", () => {
    expect(Object.keys(RISK_CATEGORY_LABEL).sort()).toEqual(
      [
        "AI_HALLUCINATION",
        "COMMERCIAL",
        "LEGAL",
        "MISLEADING_CLAIM",
        "PRIVACY_CONFIDENTIALITY",
        "REGULATORY_COMPLIANCE",
        "REPUTATION_CULTURAL",
      ].sort(),
    );
  });
});

// The ReviewReport type bundles many fields the rendered surface does not
// read directly. We populate only what the component touches and cast.
function buildReport(category: string): ReviewReportType {
  const now = new Date("2026-06-10T10:00:00Z");
  return {
    review: {
      id: "rev_1",
      organizationId: "org_A",
      createdById: "u_1",
      title: "Sample review",
      mode: "PUBLIC_CLAIMS_REVIEW",
      audience: null,
      riskTolerance: null,
      inputText: "",
      status: "DECIDED",
      finalDecision: "NEEDS_REVISION",
      riskLevel: "YELLOW",
      createdAt: now,
      updatedAt: now,
    },
    finalDecision: "NEEDS_REVISION",
    finalDecisionLabel: "Needs revision",
    decisions: [],
    claims: [],
    findings: [
      {
        finding: {
          id: "find_1",
          reviewRequestId: "rev_1",
          claimId: null,
          category: category as never,
          severity: "YELLOW",
          title: "Unsupported superlative",
          explanation: "Claim without comparative evidence.",
          evidence: "the best",
          escalationRequired: false,
          metadata: null,
          createdAt: now,
        },
        citations: [
          {
            id: "c_1",
            findingId: "find_1",
            sourceUnitId: "u_1",
            quote: null,
            relevanceNote: null,
            createdAt: now,
            unit: {
              id: "u_1",
              policySourceId: "ps_1",
              unitKey: "ECL_ARTICLE_10",
              unitLabel: "Article 10",
              title: "Advertising compliance",
              text: "...",
              unitType: "ARTICLE",
              legalWeight: "BINDING",
              pageStart: null,
              pageEnd: null,
              topicTags: [],
              isGlobalContext: false,
              approvalStatus: "APPROVED",
              createdAt: now,
              updatedAt: now,
            },
            policySource: {
              id: "ps_1",
              organizationId: "org_A",
              sourceKey: "sa-ecommerce-law",
              name: "Saudi E-Commerce Law",
              jurisdiction: "SA",
              publisher: "MoC (KSA)",
              version: null,
              effectiveDate: null,
              sourceUrl: null,
              profile: null,
              createdAt: now,
              updatedAt: now,
            },
          },
        ],
        recommendations: [],
      },
    ],
  };
}

describe("ReviewReport — renders human-readable category labels", () => {
  beforeEach(() => cleanup());

  it.each(Object.keys(ENUM_TO_LABEL))(
    "renders the label for %s and not the raw enum",
    (cat) => {
      const { container } = render(<ReviewReport report={buildReport(cat)} />);
      expect(screen.getByText(ENUM_TO_LABEL[cat])).toBeInTheDocument();
      expect(container.textContent ?? "").not.toMatch(new RegExp(`\\b${cat}\\b`));
    },
  );

  it("still renders citations after the category label change", () => {
    render(<ReviewReport report={buildReport("MISLEADING_CLAIM")} />);
    expect(screen.getByText(/Article 10/)).toBeInTheDocument();
    expect(screen.getByText(/Advertising compliance/)).toBeInTheDocument();
  });
});

describe("review detail page — uses the category label, not the raw enum", () => {
  it("renders the riskCategoryLabel helper instead of f.category directly", () => {
    const src = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "app",
        "(dashboard)",
        "reviews",
        "[id]",
        "page.tsx",
      ),
      "utf8",
    );
    expect(src).toMatch(/riskCategoryLabel\(\s*f\.category\s*\)/);
    expect(src).not.toMatch(/\{\s*f\.category\s*\}/);
  });
});

describe("review detail polish — no AI/fetch/schema changes", () => {
  function read(p: string): string {
    return fs.readFileSync(path.resolve(__dirname, "..", "..", p), "utf8");
  }
  it("categoryLabels.ts has no provider import and no fetch()", () => {
    const src = read("components/ui/categoryLabels.ts");
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toMatch(/@\/features\/ai-review/);
  });
});
