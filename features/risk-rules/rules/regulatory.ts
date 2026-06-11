import type { Rule } from "../types";

// Wording that implies external authorization or automatic clearance for use.
// Trust Gate is internal-only and never authorizes external use — these
// phrases are RED and require escalation.

export const REGULATORY_RULES: Rule[] = [
  {
    id: "RC.APPROVED_FOR_IMMEDIATE_USE",
    pattern: /\bapproved\s+for\s+immediate(?:\s+procurement)?\s+use\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "Implies external authorization for use",
    explanation:
      'Phrases like "approved for immediate use" or "approved for immediate procurement use" imply an external authorization Trust Gate does not grant. Remove or qualify as an internal draft.',
  },
  {
    id: "RC.TREATED_AS_APPROVED",
    pattern: /\btreated\s+as\s+approved\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "Implies automatic approval",
    explanation:
      '"Treated as approved" implies an automatic clearance pathway. Every review remains pending a human reviewer\'s internal decision.',
  },
];
