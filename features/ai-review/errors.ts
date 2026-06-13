export function safeAIReviewErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message === "AI_REVIEW_ALREADY_RUN") {
    return "AI advisory review has already been run for this review record.";
  }
  if (message === "REVIEW_NOT_READY_FOR_AI") {
    return "Run rule analysis before starting the supplemental AI advisory review.";
  }
  if (
    message.includes("API_KEY") ||
    message.includes("PROVIDER") ||
    message.includes("AI_REVIEW_INPUT_EMPTY") ||
    message.includes("AI_OUTPUT_INVALID")
  ) {
    return "AI advisory provider could not complete. Check server-side provider configuration and try again.";
  }
  return "AI advisory review could not complete. Deterministic findings remain available.";
}
