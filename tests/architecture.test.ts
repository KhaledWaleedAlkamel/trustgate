import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "app");
const SKIP = new Set(["node_modules", ".next", ".git"]);

function walk(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("architecture rules", () => {
  it("pages stay thin: no app/ file imports @prisma/client directly", () => {
    const offenders: string[] = [];
    for (const file of walk(APP)) {
      const text = fs.readFileSync(file, "utf8");
      if (/from\s+["']@prisma\/client["']/.test(text)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("pages do not import the Prisma singleton directly — go through feature repositories", () => {
    const offenders: string[] = [];
    for (const file of walk(APP)) {
      const text = fs.readFileSync(file, "utf8");
      if (/from\s+["']@\/lib\/db\/prisma["']/.test(text)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the rule/AI attach paths do not apply the demo recall floor (a fired finding must never be starved of citations)", () => {
    // A rule firing already means there IS a concern; the relevance floor
    // answers a different question ("is there any violation in this text?") and
    // belongs to the open-ended demo, not the attach path. Passing it here can
    // leave a flagged finding with zero cited articles.
    const offenders: string[] = [];
    for (const rel of [
      path.join("features", "reviews", "service.ts"),
      path.join("features", "ai-review", "service.ts"),
    ]) {
      const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
      if (/minScore:\s*SEMANTIC_RELEVANCE_FLOOR/.test(text)) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it("only the isolated embedder module statically imports fastembed (onnxruntime stays out of the import graph)", () => {
    // fastembed pulls a native onnxruntime .node binding. It must never enter
    // the static import graph of the services/test suite — every consumer loads
    // it via a dynamic import() at runtime instead (see makeDbSemanticRetrieval).
    // The single allowed static importer is the embedder wrapper itself.
    const ALLOWED = path.join("lib", "sources", "fastembedEmbedder.ts");
    const offenders: string[] = [];
    for (const dir of ["app", "features", "lib", "prisma"]) {
      for (const file of walk(path.join(ROOT, dir))) {
        const rel = path.relative(ROOT, file);
        if (rel === ALLOWED) continue;
        const text = fs.readFileSync(file, "utf8");
        if (/\bfrom\s+["']fastembed["']/.test(text)) offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("each feature exposes the expected files (schemas, types, repository, service, actions)", () => {
    const featuresDir = path.join(ROOT, "features");
    const required = ["schemas.ts", "types.ts", "repository.ts", "service.ts", "actions.ts"];
    const features = fs
      .readdirSync(featuresDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(features.length).toBeGreaterThan(0);
    for (const feature of features) {
      for (const file of required) {
        const p = path.join(featuresDir, feature, file);
        expect(fs.existsSync(p), `missing features/${feature}/${file}`).toBe(true);
      }
    }
  });
});
