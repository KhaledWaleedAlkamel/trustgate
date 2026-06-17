// Lexical (bag-of-words) embedder — a deterministic, in-process stand-in for a
// real semantic model. It hashes content tokens into a fixed-width vector so any
// two texts live in the same space and cosine similarity reflects shared
// vocabulary.
//
// Why it exists: it lets the retrieval engine run in the live app with NO
// dependency install and NO database, so the UX (paste → flagged articles →
// hover text) can be tested for real. It implements the same `Embedder`
// interface as the eventual fastembed model, so swapping to true semantics is a
// one-line change. Match QUALITY is keyword-based until that swap; the flow,
// bundle, and citations are real.

import type { Embedder } from "./embedding";

const DIM = 4096;

// Small English stopword set — drop function words so similarity is driven by
// content terms (advertising, consent, breach, disclosure, …).
const STOP = new Set([
  "the", "and", "for", "are", "but", "not", "you", "your", "with", "this",
  "that", "from", "they", "their", "them", "will", "shall", "may", "any",
  "all", "such", "has", "have", "had", "was", "were", "been", "its", "our",
  "out", "who", "which", "when", "what", "where", "into", "than", "then",
  "use", "used", "using", "can", "per", "via", "about", "would", "could",
]);

function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  return matches.filter((t) => !STOP.has(t));
}

// djb2 string hash → bucket in [0, DIM).
function bucket(token: string): number {
  let h = 5381;
  for (let i = 0; i < token.length; i++) {
    h = (((h << 5) + h) + token.charCodeAt(i)) >>> 0;
  }
  return h % DIM;
}

// Sync core — used to precompute unit vectors when building a repo.
export function embedLexical(text: string): number[] {
  const v = new Array<number>(DIM).fill(0);
  for (const token of tokenize(text)) {
    v[bucket(token)] += 1;
  }
  return v;
}

export const lexicalEmbedder: Embedder = {
  model: "lexical-bow-512",
  dimensions: DIM,
  async embed(text: string) {
    return embedLexical(text);
  },
};

// Corpus-aware variant: down-weights terms common across the corpus (e.g.
// "personal data", which appears in nearly every article) and up-weights rare,
// distinctive terms ("disclose", "advertising"). This is TF-IDF cosine — a real
// retrieval method — and makes the placeholder embedder a fair stand-in so the
// demo tests the UX rather than a strawman. The query and the units MUST be
// embedded with the same instance to share the IDF space.
export interface CorpusEmbedder extends Embedder {
  embedSync(text: string): number[];
}

export function buildLexicalEmbedder(corpus: string[]): CorpusEmbedder {
  const df = new Array<number>(DIM).fill(0);
  for (const doc of corpus) {
    const buckets = new Set(tokenize(doc).map(bucket));
    for (const b of buckets) df[b] += 1;
  }
  const n = corpus.length;
  // Smoothed IDF with no additive floor: a term in every document scores ~0, so
  // corpus-wide words ("personal data") drop out and distinctive terms
  // ("disclose", "advertising") drive similarity.
  const idf = df.map((d) => Math.log((n + 1) / (d + 1)));

  const embedSync = (text: string): number[] => {
    const v = new Array<number>(DIM).fill(0);
    for (const token of tokenize(text)) {
      const b = bucket(token);
      v[b] += idf[b];
    }
    return v;
  };

  return {
    model: "lexical-tfidf-512",
    dimensions: DIM,
    embedSync,
    async embed(text: string) {
      return embedSync(text);
    },
  };
}
