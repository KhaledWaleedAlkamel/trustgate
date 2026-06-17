import { describe, it, expect } from "vitest";
import {
  EMBEDDING_MODELS,
  resolveEmbeddingChoice,
  relevanceFloorForChoice,
} from "@/lib/sources/retrievalConfig";

describe("embedding model selection (env-driven, Arabic readiness switch)", () => {
  it("defaults to BGE (English, fast) when unset or unrecognized", () => {
    expect(resolveEmbeddingChoice(undefined)).toBe("bge");
    expect(resolveEmbeddingChoice("")).toBe("bge");
    expect(resolveEmbeddingChoice("  ")).toBe("bge");
    expect(resolveEmbeddingChoice("nonsense")).toBe("bge");
    expect(resolveEmbeddingChoice("bge")).toBe("bge");
  });

  it("selects the multilingual E5 model from common spellings (case/space-insensitive)", () => {
    expect(resolveEmbeddingChoice("e5")).toBe("e5");
    expect(resolveEmbeddingChoice("E5")).toBe("e5");
    expect(resolveEmbeddingChoice("  e5 ")).toBe("e5");
    expect(resolveEmbeddingChoice("multilingual")).toBe("e5");
    expect(resolveEmbeddingChoice("multilingual-e5-large")).toBe("e5");
  });

  it("each model declares an id, dimensions, and its own calibrated relevance floor", () => {
    expect(EMBEDDING_MODELS.bge.id).toBe("bge-small-en-v1.5");
    expect(EMBEDDING_MODELS.bge.dimensions).toBe(384);
    expect(EMBEDDING_MODELS.e5.id).toBe("multilingual-e5-large");
    expect(EMBEDDING_MODELS.e5.dimensions).toBe(1024);
    // BGE has a working absolute floor (live-calibrated 0.62).
    expect(EMBEDDING_MODELS.bge.relevanceFloor).toBe(0.62);
    // E5's floor is DISABLED (0) on purpose — live calibration showed E5 cosines
    // don't separate in/out-of-domain on this corpus, so precision is the LLM's
    // job, not an absolute gate. Guards against re-introducing a bogus threshold.
    expect(EMBEDDING_MODELS.e5.relevanceFloor).toBe(0);
  });

  it("maps a choice to its floor (so call sites stay model-agnostic)", () => {
    expect(relevanceFloorForChoice("bge")).toBe(EMBEDDING_MODELS.bge.relevanceFloor);
    expect(relevanceFloorForChoice("e5")).toBe(EMBEDDING_MODELS.e5.relevanceFloor);
  });
});
