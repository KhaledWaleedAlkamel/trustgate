import type { Rule } from "../types";

export const MISLEADING_RULES: Rule[] = [
  {
    id: "MC.100_PERCENT_COMPLIANT",
    pattern: /\b100\s*%\s*compliant\b/i,
    category: "MISLEADING_CLAIM",
    severity: "RED",
    title: "Absolute compliance claim",
    explanation:
      '"100% compliant" is an absolute claim. Compliance depends on scope, jurisdiction, and audit evidence — qualify or remove.',
  },
  {
    id: "MC.FULLY_COMPLIANT",
    pattern: /\bfully\s+compliant\b/i,
    category: "MISLEADING_CLAIM",
    severity: "RED",
    title: "Absolute compliance claim",
    explanation: '"Fully compliant" implies completeness without evidence. Qualify the scope.',
  },
  {
    id: "MC.GUARANTEED_COMPLIANCE",
    pattern: /\bguaranteed\s+compliance\b/i,
    category: "MISLEADING_CLAIM",
    severity: "RED",
    title: "Guaranteed compliance",
    explanation: "Compliance cannot be guaranteed unilaterally. Use evidence-based language.",
  },
  {
    id: "MC.GUARANTEED",
    pattern: /\bguaranteed\b/i,
    category: "MISLEADING_CLAIM",
    severity: "YELLOW",
    title: "Unqualified guarantee",
    explanation: '"Guaranteed" without scope and evidence is a misleading-claim risk.',
  },
  {
    id: "MC.SUPERLATIVE_BEST",
    pattern: /\b(?:we\s+are\s+)?the\s+best\b/i,
    category: "MISLEADING_CLAIM",
    severity: "YELLOW",
    title: "Unsupported superlative",
    explanation: '"The best" requires comparative evidence or independent ranking.',
  },
  {
    id: "MC.FASTEST",
    pattern: /\bfastest\b/i,
    category: "MISLEADING_CLAIM",
    severity: "YELLOW",
    title: "Unsupported superlative",
    explanation: '"Fastest" requires a benchmark and citation.',
  },
  {
    id: "MC.OFFICIAL_PARTNER",
    pattern: /\bofficial\s+partner\b/i,
    category: "MISLEADING_CLAIM",
    severity: "YELLOW",
    title: "Partnership claim",
    explanation: '"Official partner" requires evidence of a formal agreement.',
  },
];
