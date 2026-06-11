// Aggregator: the deterministic ruleset. Split by category for readability.
// Each rule fires independently; multiple rules may match the same span.

import type { Rule } from "./types";
import { MISLEADING_RULES } from "./rules/misleading";
import { PRIVACY_RULES } from "./rules/privacy";
import { LEGAL_RULES } from "./rules/legal";
import { COMMERCIAL_RULES } from "./rules/commercial";
import { AI_HALLUCINATION_RULES } from "./rules/aiHallucination";
import { REGULATORY_RULES } from "./rules/regulatory";

export const RULES: Rule[] = [
  ...MISLEADING_RULES,
  ...PRIVACY_RULES,
  ...LEGAL_RULES,
  ...COMMERCIAL_RULES,
  ...AI_HALLUCINATION_RULES,
  ...REGULATORY_RULES,
];
