import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { safeAIReviewErrorMessage } from "../errors";

const ACTIONS = path.resolve(__dirname, "..", "actions.ts");

describe("runAIReviewAction wiring", () => {
  it("calls the AI review service, not deterministic rule analysis", () => {
    const src = fs.readFileSync(ACTIONS, "utf8");
    expect(src).toMatch(/aiReviewService\.runAIReviewForUser/);
    expect(src).not.toMatch(/analyzeReviewAction|analyzeReviewForUser|reviewsService/);
  });

  it("returns safe provider errors without leaking secrets", () => {
    const message = safeAIReviewErrorMessage(
      new Error("DEEPSEEK_PROVIDER_REQUEST_FAILED: ds-secret-key"),
    );
    expect(message).toMatch(/AI advisory provider could not complete/i);
    expect(message).not.toMatch(/ds-secret-key|DEEPSEEK_API_KEY|OPENAI_API_KEY/);
  });

  it("returns a safe already-run message", () => {
    expect(safeAIReviewErrorMessage(new Error("AI_REVIEW_ALREADY_RUN"))).toMatch(
      /already been run/i,
    );
  });
});
