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
    // Verb form ("ExampleCo guarantees delivery within 24 hours"). The
    // adjectival GUARANTEED_DELIVERY pattern above does not catch it.
    id: "CM.GUARANTEES_DELIVERY",
    pattern: /\bguarantees\s+delivery\b/i,
    category: "COMMERCIAL",
    severity: "RED",
    title: "Guaranteed delivery",
    explanation:
      'Promising to "guarantee delivery" binds the organization to specific timing — escalate to commercial review.',
  },
  {
    id: "CM.DELIVERY_WITHIN_HOURS",
    pattern: /\bdelivery\s+within\s+\d+\s+hours?\b/i,
    category: "COMMERCIAL",
    severity: "YELLOW",
    title: "Specific delivery window",
    explanation:
      'A specific delivery window (e.g. "delivery within 24 hours") is a commercial commitment. Confirm capacity and qualify conditions.',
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
