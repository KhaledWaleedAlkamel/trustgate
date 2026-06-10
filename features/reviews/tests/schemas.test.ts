import { describe, it, expect } from "vitest";
import { CreateReviewRequestSchema } from "../schemas";

describe("CreateReviewRequestSchema", () => {
  it("accepts a valid payload", () => {
    const r = CreateReviewRequestSchema.safeParse({
      title: "Q1 marketing email",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "We are the #1 provider in the region.",
    });
    expect(r.success).toBe(true);
  });

  it("rejects an empty title", () => {
    const r = CreateReviewRequestSchema.safeParse({
      title: "",
      mode: "PUBLIC_CLAIMS_REVIEW",
      inputText: "x",
    });
    expect(r.success).toBe(false);
  });

  it("rejects an unknown review mode", () => {
    const r = CreateReviewRequestSchema.safeParse({
      title: "x",
      mode: "MATTER_REVIEW",
      inputText: "x",
    });
    expect(r.success).toBe(false);
  });
});
