// Default AI provider for production wiring. Mock-only in Step 6.
// Real providers must be added behind a feature flag and must not be the default
// until an approved-provider policy and confidential-data policy are in place.

export { mockAIProvider as defaultAIProvider } from "./mockProvider";
export type { AIProvider, AIProviderInput, AIProviderResult } from "./types";
