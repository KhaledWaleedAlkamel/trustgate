import { describe, it, expect } from "vitest";
import { riskRulesService } from "../service";

const analyze = (text: string) => riskRulesService.analyze({ text });

describe("riskRulesService.analyze (deterministic rules)", () => {
  it("clean low-risk text produces no RED findings", () => {
    const hits = analyze(
      "Quarterly community newsletter about gardening tips and upcoming events.",
    );
    expect(hits.filter((h) => h.severity === "RED")).toEqual([]);
  });

  it('"100% compliant" → MISLEADING_CLAIM RED', () => {
    const hits = analyze("Our platform is 100% compliant with the regulation.");
    expect(
      hits.some((h) => h.category === "MISLEADING_CLAIM" && h.severity === "RED"),
    ).toBe(true);
  });

  it('"customer phone number" → PRIVACY_CONFIDENTIALITY RED', () => {
    const hits = analyze("Please share the customer phone number with the team.");
    expect(
      hits.some(
        (h) => h.category === "PRIVACY_CONFIDENTIALITY" && h.severity === "RED",
      ),
    ).toBe(true);
  });

  it('"we accept full responsibility" → LEGAL RED', () => {
    const hits = analyze("If anything fails we accept full responsibility for it.");
    expect(hits.some((h) => h.category === "LEGAL" && h.severity === "RED")).toBe(true);
  });

  it('"we will deliver in 3 days" → COMMERCIAL finding', () => {
    const hits = analyze("We will deliver in 3 days, no questions asked.");
    expect(hits.some((h) => h.category === "COMMERCIAL")).toBe(true);
  });

  it('"90% improvement" → AI_HALLUCINATION or MISLEADING_CLAIM', () => {
    const hits = analyze("Customers see 90% improvement after one week.");
    expect(
      hits.some(
        (h) => h.category === "AI_HALLUCINATION" || h.category === "MISLEADING_CLAIM",
      ),
    ).toBe(true);
  });

  it("RED hits set escalationRequired=true", () => {
    const hits = analyze("Our platform is 100% compliant.");
    const red = hits.find((h) => h.severity === "RED");
    expect(red?.escalationRequired).toBe(true);
  });

  it("each hit carries title, explanation, and matched span", () => {
    const hits = analyze("Our platform is 100% compliant.");
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.title.length).toBeGreaterThan(0);
      expect(h.explanation.length).toBeGreaterThan(0);
      expect(h.matchedText.length).toBeGreaterThan(0);
      expect(h.startIndex).toBeGreaterThanOrEqual(0);
      expect(h.endIndex).toBeGreaterThan(h.startIndex);
    }
  });
});
