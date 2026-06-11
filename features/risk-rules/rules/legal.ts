import type { Rule } from "../types";

export const LEGAL_RULES: Rule[] = [
  {
    // Broadened from `\bwe\s+accept\s+full\s+responsibility\b` so the
    // imperative-without-subject form ("accept full responsibility for any
    // losses") still fires.
    id: "LG.ACCEPT_FULL_RESPONSIBILITY",
    pattern: /\baccept(?:s|ing|ed)?\s+full\s+responsibility\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Unbounded responsibility acceptance",
    explanation:
      "Accepting full responsibility creates open-ended liability. Use bounded language.",
  },
  {
    id: "LG.RESPONSIBILITY_FOR_LOSSES",
    pattern: /\bresponsibility\s+for\s+any\s+(?:losses?|damages?)\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Open-ended responsibility for losses",
    explanation:
      "Accepting responsibility for any losses or damages is an unbounded liability commitment. Bound the scope or remove.",
  },
  {
    id: "LG.ANY_LOSSES",
    pattern: /\bany\s+losses\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Open-ended losses language",
    explanation:
      '"Any losses" is unbounded and binds the organization to undefined exposure. Qualify or remove.',
  },
  {
    id: "LG.DELAY_RELATED_IMPACT",
    pattern: /\bdelay[-\s]related\s+impact\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Open-ended delay impact",
    explanation:
      "Promising to cover delay-related impact creates open-ended consequential-loss exposure. Escalate to legal pre-review.",
  },
  {
    id: "LG.WE_ARE_LIABLE",
    pattern: /\bwe\s+are\s+liable\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Liability admission",
    explanation: "Admitting liability in writing has legal effect. Escalate to legal pre-review.",
  },
  {
    id: "LG.OUR_FAULT",
    pattern: /\bour\s+fault\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Fault admission",
    explanation: "Admitting fault in writing has legal effect. Escalate to legal pre-review.",
  },
];
