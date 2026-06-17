// Embedding abstraction for semantic retrieval.
//
// The retrieval engine depends only on the `Embedder` interface and the pure
// `cosineSimilarity` function below. The real local model (fastembed /
// bge-small-en) is a separate concrete implementation wired behind the
// dependency/DB gate; tests use a deterministic stub. This keeps the retrieval
// logic fully testable with no install and no network.
//
// At this corpus size (~500 units) similarity is computed in-process over the
// candidate set — no external vector database is required.

export interface Embedder {
  readonly model: string;
  readonly dimensions: number;
  embed(text: string): Promise<number[]>;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(
      `cosineSimilarity: dimension mismatch (${a.length} vs ${b.length})`,
    );
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
