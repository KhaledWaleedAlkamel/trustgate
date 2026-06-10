import type { Rule } from "../types";

export const COMMERCIAL_RULES: Rule[] = [
  {
    id: "CM.WE_WILL_DELIVER",
    pattern: /\bwe\s+will\s+deliver\b/i,
    category: "COMMERCIAL",
    severity: "YELLOW",
    title: "Delivery commitment",
    explanation: "Explicit delivery promises become commercial commitments. Qualify with conditions.",
  },
  {
    id: "CM.GUARANTEED_DELIVERY",
    pattern: /\bguaranteed\s+delivery\b/i,
    category: "COMMERCIAL",
    severity: "RED",
    title: "Guaranteed delivery",
    explanation: "A delivery guarantee binds the organization to specific timing — escalate to commercial review.",
  },
  {
    id: "CM.SLA",
    pattern: /\bSLA\b/i,
    category: "COMMERCIAL",
    severity: "YELLOW",
    title: "SLA reference",
    explanation: "Service-level commitments are contractual. Confirm the cited SLA exists and matches.",
  },
  {
    id: "CM.FREE_SUPPORT_FOREVER",
    pattern: /\bfree\s+support\s+forever\b/i,
    category: "COMMERCIAL",
    severity: "RED",
    title: "Open-ended free support",
    explanation: '"Free support forever" creates an indefinite commercial commitment.',
  },
];
