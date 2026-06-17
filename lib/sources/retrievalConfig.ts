// Single source of truth for semantic-retrieval tuning, shared by the demo
// route, the real review flow, and the seed. Keeping these here means a model
// or corpus change recalibrates one place instead of hunting call sites.
//
// Two embedders are supported (Arabic readiness): BGE-small (English, 384-dim,
// fast, ~30 MB) and multilingual-e5-large (1024-dim, ~100 languages incl.
// Arabic, ~2.2 GB). The active model is chosen by the EMBEDDING_MODEL env var.
// The DB must be (re-)seeded with the SAME model that the query engine uses —
// cosine across two different models / dimensions is meaningless — so switching
// models means: set EMBEDDING_MODEL, then `npm run db:seed:semantic`.

export type EmbeddingChoice = "bge" | "e5";

export interface EmbeddingModelConfig {
  id: string; // stamped into SourceUnit.embeddingModel at seed time
  dimensions: number;
  // Minimum cosine(+weight) for a unit to count as a "likely violation".
  // Embedder- AND corpus-specific: re-measure whenever either changes.
  relevanceFloor: number;
}

export const EMBEDDING_MODELS: Record<EmbeddingChoice, EmbeddingModelConfig> = {
  // Calibrated for the 3-document KSA corpus: in-domain top scores ~0.70–0.79,
  // out-of-domain (green bond, weather, pizza) ~0.48–0.57 → 0.62 separates them.
  bge: { id: "bge-small-en-v1.5", dimensions: 384, relevanceFloor: 0.62 },
  // multilingual-e5-large. Floor DISABLED (0) on purpose: live calibration
  // (scripts/verifyMultilingualRetrieval.ts) showed E5 cosines compress into a
  // narrow high band (~0.86–0.91) for ALL text pairs on this corpus, so
  // out-of-domain noise (weather 0.888, green bond 0.882) scores AS HIGH as real
  // violations (in-domain min 0.881) — no absolute threshold separates them.
  // E5's value here is cross-lingual RECALL (Arabic ad → right article in the
  // pool); PRECISION comes from the LLM grounding step (design: retrieval =
  // recall, LLM = precision), not this cheap gate. A query-relative (margin/
  // z-score) gate or storing the Arabic binding text would restore separability.
  e5: { id: "multilingual-e5-large", dimensions: 1024, relevanceFloor: 0 },
};

export function resolveEmbeddingChoice(env?: string | null): EmbeddingChoice {
  const v = (env ?? "").trim().toLowerCase();
  if (v === "e5" || v === "multilingual" || v === "multilingual-e5-large") {
    return "e5";
  }
  return "bge";
}

export function relevanceFloorForChoice(choice: EmbeddingChoice): number {
  return EMBEDDING_MODELS[choice].relevanceFloor;
}

// The active choice for this process, frozen at module-eval (env is fixed for a
// process lifetime). Server-side only; the demo/real-flow composition roots run
// on the server.
export const ACTIVE_EMBEDDING_CHOICE = resolveEmbeddingChoice(
  process.env.EMBEDDING_MODEL,
);

// Back-compat exports — value now tracks the active model so existing call
// sites (reviews/ai-review services, demo page) stay model-agnostic.
export const SEMANTIC_RELEVANCE_FLOOR = relevanceFloorForChoice(
  ACTIVE_EMBEDDING_CHOICE,
);

// Bundle width: how many primaries before dependency expansion. Design §6 calls
// for K≈5 ("the 5-articles-combined behaviour"); 5 keeps citation lists focused
// rather than flooding a finding with 8 loosely-related articles.
export const SEMANTIC_BUNDLE_K = 5;
