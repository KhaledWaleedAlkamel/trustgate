import type { Rule } from "../types";

export const LEGAL_RULES: Rule[] = [
  {
    id: "LG.ACCEPT_FULL_RESPONSIBILITY",
    pattern: /\bwe\s+accept\s+full\s+responsibility\b/i,
    category: "LEGAL",
    severity: "RED",
    title: "Unbounded responsibility acceptance",
    explanation: "Accepting full responsibility creates open-ended liability. Use bounded language.",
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
