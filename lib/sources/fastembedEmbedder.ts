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
//
// (A multilingual embedder for Arabic readiness is deferred — see
// backup/realflow-arabic-wip.)

import { FlagEmbedding, EmbeddingModel } from "fastembed";
import type { Embedder } from "./embedding";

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
