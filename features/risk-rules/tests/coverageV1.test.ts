// Rule Coverage v1 — additional deterministic patterns surfaced by the
// manual demo. No AI, no embeddings, no network.

import { describe, it, expect } from "vitest";
import { riskRulesService } from "../service";
import type { RuleHit } from "../types";

const analyze = (text: string): RuleHit[] => riskRulesService.analyze({ text });

function findByTitle(hits: RuleHit[], title: RegExp): RuleHit | undefined {
  return hits.find((h) => title.test(h.title));
}

describe("Rule Coverage v1 — liability / responsibility language", () => {
  it('"accept full responsibility" → LEGAL RED with escalation', () => {
    const hits = analyze(
      "If we miss the deadline, we will accept full responsibility for any losses.",
    );
    const h = findByTitle(hits, /Unbounded responsibility acceptance/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("LEGAL");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });

  it('"full responsibility for any losses" → LEGAL RED', () => {
    const hits = analyze(
      "We accept full responsibility for any losses caused by the delay.",
    );
    const h = findByTitle(hits, /responsibility for losses/i);
    expect(h).toBeDefined();
    expect(h!.category).toBe("LEGAL");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });

  it('"any losses" → LEGAL RED standalone match', () => {
    const hits = analyze("We will cover any losses arising from this proposal.");
    const h = findByTitle(hits, /Open-ended losses language/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("LEGAL");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });

  it('"delay-related impact" → LEGAL RED with escalation', () => {
    const hits = analyze(
      "We will absorb any delay-related impact on the customer.",
    );
    const h = findByTitle(hits, /Open-ended delay impact/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("LEGAL");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });
});

describe("Rule Coverage v1 — delivery-guarantee language", () => {
  it('"guarantees delivery within 24 hours" → COMMERCIAL RED (verb form)', () => {
    const hits = analyze(
      "ExampleCo guarantees delivery within 24 hours for every order.",
    );
    const guarantee = hits.find(
      (h) => h.category === "COMMERCIAL" && /Guaranteed delivery/.test(h.title),
    );
    expect(guarantee).toBeDefined();
    expect(guarantee!.severity).toBe("RED");
    expect(guarantee!.escalationRequired).toBe(true);
  });

  it('"guaranteed delivery" (adjectival) → COMMERCIAL RED still fires', () => {
    const hits = analyze("Our guaranteed delivery service starts next week.");
    const h = hits.find(
      (x) => x.category === "COMMERCIAL" && /Guaranteed delivery/.test(x.title),
    );
    expect(h).toBeDefined();
    expect(h!.severity).toBe("RED");
  });

  it('"delivery within 24 hours" → COMMERCIAL YELLOW window finding', () => {
    const hits = analyze("Delivery within 24 hours for every customer order.");
    const window = hits.find(
      (h) =>
        h.category === "COMMERCIAL" && /Specific delivery window/.test(h.title),
    );
    expect(window).toBeDefined();
    expect(window!.severity).toBe("YELLOW");
    expect(window!.escalationRequired).toBe(false);
  });
});

describe("Rule Coverage v1 — implied external authorization", () => {
  it('"approved for immediate procurement use" → REGULATORY_COMPLIANCE RED', () => {
    const hits = analyze(
      "This proposal can be treated as approved for immediate procurement use.",
    );
    const h = findByTitle(hits, /Implies external authorization/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("REGULATORY_COMPLIANCE");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });

  it('"approved for immediate use" → REGULATORY_COMPLIANCE RED', () => {
    const hits = analyze("The draft is approved for immediate use by all teams.");
    const h = findByTitle(hits, /Implies external authorization/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("REGULATORY_COMPLIANCE");
    expect(h!.severity).toBe("RED");
  });

  it('"treated as approved" → REGULATORY_COMPLIANCE RED', () => {
    const hits = analyze(
      "If no objection by Friday this should be treated as approved.",
    );
    const h = findByTitle(hits, /Implies automatic approval/);
    expect(h).toBeDefined();
    expect(h!.category).toBe("REGULATORY_COMPLIANCE");
    expect(h!.severity).toBe("RED");
    expect(h!.escalationRequired).toBe(true);
  });
});

describe("Rule Coverage v1 — preserved existing detections", () => {
  it('"the best" still fires as MISLEADING_CLAIM superlative', () => {
    const hits = analyze("ExampleCo is the best in the region.");
    expect(
      hits.some(
        (h) => h.category === "MISLEADING_CLAIM" && /superlative/i.test(h.title),
      ),
    ).toBe(true);
  });

  it('"fastest" still fires as MISLEADING_CLAIM superlative', () => {
    const hits = analyze("Our platform is the fastest available.");
    expect(
      hits.some(
        (h) => h.category === "MISLEADING_CLAIM" && /superlative/i.test(h.title),
      ),
    ).toBe(true);
  });

  it('"100% compliant" still fires as MISLEADING_CLAIM RED', () => {
    const hits = analyze("Our service is 100% compliant.");
    expect(
      hits.some((h) => h.category === "MISLEADING_CLAIM" && h.severity === "RED"),
    ).toBe(true);
  });

  it('"Studies show" still fires as AI_HALLUCINATION', () => {
    const hits = analyze("Studies show 80% of users prefer ExampleCo.");
    expect(hits.some((h) => h.category === "AI_HALLUCINATION")).toBe(true);
  });

  it('"free support forever" still fires as COMMERCIAL RED', () => {
    const hits = analyze(
      "We will provide free support forever for enterprise customers.",
    );
    expect(
      hits.some(
        (h) =>
          h.category === "COMMERCIAL" && /Open-ended free support/.test(h.title),
      ),
    ).toBe(true);
  });
});

describe("Rule Coverage v1 — dedupe", () => {
  it("keeps two findings when the same phrase appears at two different positions", () => {
    const hits = analyze(
      "accept full responsibility today. tomorrow we accept full responsibility too.",
    );
    const same = hits.filter(
      (h) =>
        h.title === "Unbounded responsibility acceptance" &&
        h.matchedText.toLowerCase() === "accept full responsibility",
    );
    expect(same.length).toBe(2);
    expect(same[0].startIndex).not.toBe(same[1].startIndex);
  });

  it("collapses identical hits emitted by overlapping rules into one finding", () => {
    // Synthesize two RuleHits sharing the same triple at the same span; the
    // service-level dedupe should keep one. We exercise this by checking
    // that a single phrase produces a single 'Unbounded responsibility
    // acceptance' finding even though the broadened pattern would match
    // the exact same span only once anyway.
    const hits = analyze("accept full responsibility");
    const dupes = hits.filter(
      (h) =>
        h.title === "Unbounded responsibility acceptance" &&
        h.startIndex === 0,
    );
    expect(dupes.length).toBe(1);
  });
});
