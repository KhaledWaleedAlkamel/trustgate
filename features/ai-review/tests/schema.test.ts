import { describe, it, expect } from "vitest";
import { AIReviewOutputSchema } from "../schemas";

function validOutput() {
  return {
    executiveSummary: "Short summary of the AI review.",
    claims: [
      {
        text: "We are the fastest provider.",
        claimType: "SUPERLATIVE",
        sourceStatus: "SOURCE_REQUIRED" as const,
        confidence: 0.6,
      },
    ],
    findings: [
      {
        category: "MISLEADING_CLAIM" as const,
        severity: "YELLOW" as const,
        title: "Superlative without benchmark",
        explanation: "The text claims to be fastest without citing comparison.",
        escalationRequired: false,
      },
    ],
    recommendations: [
      {
        findingTitle: "Superlative without benchmark",
        action: "Add benchmark citation or remove superlative.",
        ownerRole: "REVIEWER",
      },
    ],
    questionsForReviewer: ["Is the audience appropriate?"],
    boundaryNotice:
      "This output is advisory and requires human review before publication or commitment.",
  };
}

describe("AIReviewOutputSchema", () => {
  it("accepts a valid AI output", () => {
    const r = AIReviewOutputSchema.safeParse(validOutput());
    expect(r.success).toBe(true);
  });

  it("accepts supplied source unit references on findings", () => {
    const o = validOutput();
    (
      o.findings[0] as typeof o.findings[number] & {
        sourceReferences: Array<{ source_unit_id: string }>;
      }
    ).sourceReferences = [{ source_unit_id: "PDPL_ARTICLE_19" }];
    const r = AIReviewOutputSchema.safeParse(o);
    expect(r.success).toBe(true);
  });

  it("rejects missing boundaryNotice", () => {
    const o = validOutput() as Record<string, unknown>;
    delete o.boundaryNotice;
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });

  it("rejects unknown finding category", () => {
    const o = validOutput();
    (o.findings[0] as { category: string }).category = "MATTER_RISK";
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });

  it("rejects out-of-range confidence", () => {
    const o = validOutput();
    o.claims[0].confidence = 1.5;
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });

  it("rejects an unknown sourceStatus", () => {
    const o = validOutput();
    (o.claims[0] as { sourceStatus: string }).sourceStatus = "MAGIC_OK";
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });

  it("rejects output that tries to include finalDecision", () => {
    const o = {
      ...validOutput(),
      finalDecision: "APPROVED_FOR_USE",
    };
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });

  it("rejects finding-level approval state fields", () => {
    const o = validOutput();
    (o.findings[0] as typeof o.findings[number] & { approvalState: string }).approvalState =
      "APPROVED";
    expect(AIReviewOutputSchema.safeParse(o).success).toBe(false);
  });
});
