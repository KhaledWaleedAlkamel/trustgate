import { describe, it, expect, vi } from "vitest";
import type { Embedder } from "@/lib/sources/embedding";
import { makeTranslatingEmbedder } from "@/lib/sources/translatingEmbedder";

// A fake base embedder that records the exact text it was asked to embed, so we
// can assert WHICH text reached the (English-only) model.
function fakeBase(): Embedder & { lastText: string | null } {
  const state = { lastText: null as string | null };
  return {
    model: "fake",
    dimensions: 3,
    async embed(text: string) {
      state.lastText = text;
      return [1, 0, 0];
    },
    get lastText() {
      return state.lastText;
    },
    set lastText(v: string | null) {
      state.lastText = v;
    },
  };
}

const AR = "سنبيع بياناتك الشخصية لشركائنا التجاريين بدون موافقتك";
const EN = "We will sell your personal data to our partners without consent";

describe("makeTranslatingEmbedder", () => {
  it("embeds English input directly — no translation call", async () => {
    const base = fakeBase();
    const translate = vi.fn(async (t: string) => `TRANSLATED:${t}`);
    const embedder = makeTranslatingEmbedder({ base, translate });

    await embedder.embed(EN);

    expect(translate).not.toHaveBeenCalled();
    expect(base.lastText).toBe(EN);
  });

  it("translates Arabic input, then embeds the ENGLISH translation", async () => {
    const base = fakeBase();
    const translate = vi.fn(async () => EN);
    const embedder = makeTranslatingEmbedder({ base, translate });

    await embedder.embed(AR);

    expect(translate).toHaveBeenCalledWith(AR);
    expect(base.lastText).toBe(EN); // the model never sees the raw Arabic
  });

  it("falls back to embedding the original Arabic when translation throws", async () => {
    const base = fakeBase();
    const translate = vi.fn(async () => {
      throw new Error("QUERY_TRANSLATION_REQUEST_FAILED");
    });
    const embedder = makeTranslatingEmbedder({ base, translate });

    const vec = await embedder.embed(AR); // must not throw

    expect(vec).toEqual([1, 0, 0]);
    expect(base.lastText).toBe(AR); // degraded, but non-breaking
  });

  it("falls back to the original when translation returns empty", async () => {
    const base = fakeBase();
    const translate = vi.fn(async () => "   ");
    const embedder = makeTranslatingEmbedder({ base, translate });

    await embedder.embed(AR);

    expect(base.lastText).toBe(AR);
  });

  it("preserves the base embedder's dimensions (cosine stays comparable)", () => {
    const base = fakeBase();
    const embedder = makeTranslatingEmbedder({
      base,
      translate: async (t) => t,
    });
    expect(embedder.dimensions).toBe(base.dimensions);
  });
});
