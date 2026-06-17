import { describe, it, expect } from "vitest";
import { makePdplDemoRetrieval } from "../fixtures/pdplDemoRepo";

// End-to-end retrieval over the REAL 43-article PDPL fixture with the TF-IDF
// lexical embedder — the exact stack the live demo page uses. Proves the product
// goal in logic: an advertising/marketing ad surfaces Article 25 with its bundle.

const svc = makePdplDemoRetrieval();

// Each: an ad/announcement and the article its plausible bundle should lead with.
const CASES: Array<{ label: string; text: string; expectTop: string }> = [
  { label: "advertising email", text: "We will email you our latest advertising offers and promotions.", expectTop: "PDPL_ART_25" },
  { label: "marketing opt-out", text: "We will keep marketing to you unless you opt out.", expectTop: "PDPL_ART_26" },
  { label: "cross-border transfer", text: "We may transfer your data to servers outside the Kingdom.", expectTop: "PDPL_ART_29" },
  { label: "breach", text: "We accept full responsibility for any data breach.", expectTop: "PDPL_ART_20" },
];

describe("PDPL retrieval — real fixture + TF-IDF lexical embedder", () => {
  it.each(CASES)("leads the bundle with $expectTop for: $label", async ({ text, expectTop }) => {
    const bundle = await svc.retrieveBundle({ organizationId: "demo", text });
    expect(bundle.primary[0]?.unitKey).toBe(expectTop);
  });

  it("brings the dependency bundle along — consent + global definitions as context, marketing as related", async () => {
    const ad = "We will email you our latest advertising offers and promotions.";
    const bundle = await svc.retrieveBundle({ organizationId: "demo", text: ad, k: 1 });
    const contextKeys = bundle.context.map((u) => u.unitKey);
    const relatedKeys = bundle.related.map((u) => u.unitKey);
    expect(contextKeys).toContain("PDPL_ART_5"); // consent (DEPENDS_ON)
    expect(contextKeys).toContain("PDPL_ART_1"); // definitions (global, auto-attached)
    expect(relatedKeys).toContain("PDPL_ART_26"); // marketing (RELATED_TO)
  });

  it("every retrieved unit carries citation fields for the hover surface", async () => {
    const bundle = await svc.retrieveBundle({
      organizationId: "demo",
      text: "advertising email consent",
      k: 1,
    });
    const top = bundle.primary[0];
    expect(top.sourceName).toBe("Personal Data Protection Law");
    expect(top.unitLabel).toMatch(/^Article \d+$/);
    expect(top.text.length).toBeGreaterThan(20);
  });

  it("never surfaces the repealed Article 32", async () => {
    const bundle = await svc.retrieveBundle({
      organizationId: "demo",
      text: "repealed provision",
      k: 10,
    });
    const all = [...bundle.primary, ...bundle.context, ...bundle.related].map((u) => u.unitKey);
    expect(all).not.toContain("PDPL_ART_32");
  });

  it("keeps the bundle plausible — primaries are capped at k", async () => {
    const bundle = await svc.retrieveBundle({
      organizationId: "demo",
      text: "We will email you our latest advertising offers and promotions.",
      k: 5,
    });
    expect(bundle.primary.length).toBeLessThanOrEqual(5);
  });
});
