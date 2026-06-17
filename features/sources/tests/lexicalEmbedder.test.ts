import { describe, it, expect } from "vitest";
import { embedLexical, lexicalEmbedder } from "@/lib/sources/lexicalEmbedder";
import { cosineSimilarity } from "@/lib/sources/embedding";

describe("lexicalEmbedder", () => {
  it("produces a fixed-width vector matching the declared dimensions", () => {
    expect(embedLexical("hello world").length).toBe(lexicalEmbedder.dimensions);
  });

  it("is deterministic", () => {
    expect(embedLexical("advertising email consent")).toEqual(
      embedLexical("advertising email consent"),
    );
  });

  it("scores topically-similar text higher than unrelated text", () => {
    const query = embedLexical("sending advertising email without consent");
    const advertising = embedLexical(
      "Controller may not use email to send advertising materials without prior consent",
    );
    const breach = embedLexical(
      "The Controller shall notify the authority of any data breach",
    );
    expect(cosineSimilarity(query, advertising)).toBeGreaterThan(
      cosineSimilarity(query, breach),
    );
  });

  it("implements the Embedder interface", async () => {
    const v = await lexicalEmbedder.embed("test");
    expect(v).toEqual(embedLexical("test"));
  });
});
