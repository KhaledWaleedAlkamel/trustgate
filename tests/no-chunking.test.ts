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

describe("source ingestion — no random chunking, no embeddings, no PDF parsing", () => {
  it("no SourceChunk model, class, interface, or type", () => {
    expect(scan(/\b(model|class|interface|type)\s+SourceChunk\b/)).toEqual([]);
  });

  it("no random-chunking code patterns", () => {
    expect(scan(/\bchunkText\b|\bchunkOverlap\b|chunk_size\b|RecursiveCharacterTextSplitter/)).toEqual([]);
  });

  it("no embeddings / vector-search code", () => {
    expect(scan(/createEmbedding|embeddings\.create|vectorSearch|vectorStore|pinecone|qdrant|weaviate|pgvector/i)).toEqual([]);
  });

  it("no PDF parsing libraries", () => {
    expect(scan(/pdf-parse|pdfjs-dist|pdftotext|mupdf|pdfminer/i)).toEqual([]);
  });
});
