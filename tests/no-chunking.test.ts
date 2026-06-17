import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const SCAN = ["features", "lib", "prisma"];
const SKIP = new Set(["node_modules", ".next", ".git", "tests"]);

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|prisma)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function allFiles(): string[] {
  const out: string[] = [];
  for (const d of SCAN) walk(path.join(ROOT, d), out);
  return out;
}

function scan(re: RegExp): string[] {
  return allFiles().filter((f) => re.test(fs.readFileSync(f, "utf8")));
}

// Amended (see docs/BUILD_PLAN.md decision #3 / docs/SEMANTIC_RETRIEVAL_DESIGN.md):
// embeddings are now adopted, but ONLY over whole source units — never chunks —
// and ONLY locally. The bans that still hold: no random chunking, no remote
// embedding API (keeps source/ad text on the machine), no external managed
// vector database (Postgres/pgvector in our own DB is the chosen path), no
// runtime PDF parsing.
describe("source ingestion — no chunking, local-only embeddings, no PDF parsing", () => {
  it("no SourceChunk model, class, interface, or type", () => {
    expect(scan(/\b(model|class|interface|type)\s+SourceChunk\b/)).toEqual([]);
  });

  it("no random-chunking code patterns (embeddings are over whole units)", () => {
    expect(scan(/\bchunkText\b|\bchunkOverlap\b|chunk_size\b|RecursiveCharacterTextSplitter/)).toEqual([]);
  });

  it("keeps embeddings local — no remote embedding API, no external managed vector DB", () => {
    expect(scan(/createEmbedding|embeddings\.create|pinecone|qdrant|weaviate/i)).toEqual([]);
  });

  it("no PDF parsing libraries (PDF is provenance, not parsed at runtime)", () => {
    expect(scan(/pdf-parse|pdfjs-dist|pdftotext|mupdf|pdfminer/i)).toEqual([]);
  });
});
