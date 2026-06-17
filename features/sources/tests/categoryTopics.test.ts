import { describe, it, expect } from "vitest";
import {
  CATEGORY_TO_TOPICS,
  boostTopicsForCategory,
} from "@/lib/sources/categoryTopics";
import { TOPICS } from "@/lib/sources/topics";

describe("category → topic boost map (deterministic half of the hybrid)", () => {
  it("covers the four RiskCategory values", () => {
    expect(Object.keys(CATEGORY_TO_TOPICS).sort()).toEqual([
      "COMMERCIAL",
      "MISLEADING_CLAIM",
      "PRIVACY_CONFIDENTIALITY",
      "REGULATORY_COMPLIANCE",
    ]);
  });

  it("only references topics from the controlled vocabulary (stays valid as the corpus grows)", () => {
    const vocab = new Set<string>(TOPICS);
    for (const [category, topics] of Object.entries(CATEGORY_TO_TOPICS)) {
      for (const t of topics) {
        expect(vocab.has(t), `${category} → unknown topic "${t}"`).toBe(true);
      }
    }
  });

  it("maps MISLEADING_CLAIM to the misleading-advertising topics (so ECL Art 11 is boosted)", () => {
    expect(boostTopicsForCategory("MISLEADING_CLAIM")).toContain("misleading-claims");
    expect(boostTopicsForCategory("MISLEADING_CLAIM")).toContain("advertising");
  });

  it("returns no boost topics for an absent or unknown category (stays purely semantic)", () => {
    expect(boostTopicsForCategory(null)).toEqual([]);
    expect(boostTopicsForCategory(undefined)).toEqual([]);
    expect(boostTopicsForCategory("")).toEqual([]);
    expect(boostTopicsForCategory("NOT_A_CATEGORY")).toEqual([]);
  });
});
