// Translating embedder — the Arabic-input retrieval bridge.
//
// Wraps any base Embedder. For an Arabic query it translates to English first,
// so the English-only model (bge) can match it against the English corpus; for
// English it embeds directly. The original text is NOT mutated here — only the
// vector is affected — so the caller's display text and the advisory LLM still
// see the user's real (Arabic) wording. The translation is an ephemeral
// retrieval key, never shown.
//
// Pure composition (no model, no network of its own), so it keeps the embedder-
// isolation invariant: nothing here pulls onnxruntime or a chat client into the
// test graph. Failure is non-breaking: if translation throws or comes back
// empty, it falls back to embedding the original text (degraded recall, never an
// error).

import type { Embedder } from "./embedding";
import { detectContentLanguage, type ContentLanguage } from "./detectContentLanguage";

export interface TranslatingEmbedderDeps {
  base: Embedder;
  // Arabic → English. Throws on failure (the wrapper catches and falls back).
  translate: (text: string) => Promise<string>;
  // Defaults to detectContentLanguage; injectable for tests.
  detect?: (text: string) => ContentLanguage;
}

export function makeTranslatingEmbedder(deps: TranslatingEmbedderDeps): Embedder {
  const detect = deps.detect ?? detectContentLanguage;
  return {
    model: `${deps.base.model}+xlate`,
    dimensions: deps.base.dimensions,
    async embed(text: string): Promise<number[]> {
      if (detect(text) === "ar") {
        try {
          const english = await deps.translate(text);
          if (english.trim()) return deps.base.embed(english);
        } catch {
          // Translation unavailable — fall through and embed the original.
        }
      }
      return deps.base.embed(text);
    },
  };
}
