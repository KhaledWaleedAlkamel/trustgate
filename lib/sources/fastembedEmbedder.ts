// Real local semantic embedder — fastembed / BGE-small-en-v1.5 (384-dim).
//
// Runs fully on-device (ONNX); the model downloads once into ./local_cache
// (git-ignored). No text leaves the machine, so it satisfies the
// "no external AI for confidential data" rule while giving true semantic
// matching (e.g. "sell data to companies" ≈ "disclose to third parties").
//
// Kept in its own module so the test suite — which imports the lexical
// embedder — never pulls in onnxruntime. Only the demo page / scripts import
// this. Model load is async and one-time; callers memoize the result.
//
// BGE is asymmetric: queries get an instruction prefix, documents do not.
// `embed()` is the query path (retrieval calls it); `embedDocuments()`
// precomputes unit vectors.

import { FlagEmbedding, EmbeddingModel } from "fastembed";
import type { Embedder } from "./embedding";
import {
  resolveEmbeddingChoice,
  type EmbeddingChoice,
} from "./retrievalConfig";

export interface BatchEmbedder extends Embedder {
  embedDocuments(texts: string[]): Promise<number[][]>;
}

export async function createFastembedEmbedder(): Promise<BatchEmbedder> {
  const model = await FlagEmbedding.init({
    model: EmbeddingModel.BGESmallENV15,
    cacheDir: "local_cache",
  });

  return {
    model: "bge-small-en-v1.5",
    dimensions: 384,
    async embed(text: string) {
      return Array.from(await model.queryEmbed(text));
    },
    async embedDocuments(texts: string[]) {
      const out: number[][] = [];
      for await (const batch of model.embed(texts, 32)) {
        for (const v of batch) out.push(Array.from(v));
      }
      return out;
    },
  };
}

// Multilingual embedder — multilingual-e5-large (1024-dim, ~100 languages incl.
// Arabic). This is the Arabic-readiness path: an Arabic ad embeds into the same
// space as the (currently English) article text, so cross-lingual retrieval
// works. fastembed applies E5's required "query: " / "passage: " prefixes
// internally (queryEmbed vs embed), so callers pass raw text.
//
// ~2.2 GB model, one-time download into ./local_cache (git-ignored). Heavier and
// slower than BGE — used only at seed and query time, never in the test suite.
export async function createMultilingualEmbedder(): Promise<BatchEmbedder> {
  const model = await FlagEmbedding.init({
    model: EmbeddingModel.MLE5Large,
    cacheDir: "local_cache",
  });

  return {
    model: "multilingual-e5-large",
    dimensions: 1024,
    async embed(text: string) {
      return Array.from(await model.queryEmbed(text));
    },
    async embedDocuments(texts: string[]) {
      const out: number[][] = [];
      for await (const batch of model.embed(texts, 32)) {
        for (const v of batch) out.push(Array.from(v));
      }
      return out;
    },
  };
}

// Resolve the embedder from EMBEDDING_MODEL (default BGE). Both the seed and the
// query engine call this, guaranteeing documents and queries share one model —
// the invariant cosine relies on. Switch model => re-seed with the same env set.
export async function createConfiguredEmbedder(
  choice: EmbeddingChoice = resolveEmbeddingChoice(process.env.EMBEDDING_MODEL),
): Promise<BatchEmbedder> {
  return choice === "e5"
    ? createMultilingualEmbedder()
    : createFastembedEmbedder();
}
