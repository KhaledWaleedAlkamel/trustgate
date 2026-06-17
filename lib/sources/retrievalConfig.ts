// Single source of truth for semantic-retrieval tuning, shared by the demo
// route and the real review flow. One place to recalibrate when the model or
// corpus changes, instead of hunting call sites.
//
// Embedder: fastembed BGE-small-en-v1.5 (English, 384-dim). The multilingual
// (Arabic) embedder is deferred — its env-switch + model-aware floor live on the
// backup/realflow-arabic-wip branch and come back when we finalize.

// Minimum cosine(+weight) for a unit to count as a "likely violation". Below it,
// the text is treated as having no relevant source. Calibrated for BGE-small
// against the 3-document KSA corpus: in-domain top scores ~0.70–0.79,
// out-of-domain (green bond, weather, pizza) ~0.48–0.57, so 0.62 separates
// "likely violation" from noise. Re-measure whenever the model or corpus changes.
export const SEMANTIC_RELEVANCE_FLOOR = 0.62;

// Bundle width: how many primaries before dependency expansion. Design §6 calls
// for K≈5 ("the 5-articles-combined behaviour"); 5 keeps citation lists focused
// rather than flooding a finding with 8 loosely-related articles.
export const SEMANTIC_BUNDLE_K = 5;
