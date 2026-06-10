import type { Rule } from "../types";

export const AI_HALLUCINATION_RULES: Rule[] = [
  {
    id: "AH.ACCORDING_TO_RESEARCH",
    pattern: /\baccording\s+to\s+research\b/i,
    category: "AI_HALLUCINATION",
    severity: "YELLOW",
    title: "Unsourced research reference",
    explanation: '"According to research" without a citation is a common AI hallucination pattern.',
  },
  {
    id: "AH.STUDIES_SHOW",
    pattern: /\bstudies\s+show\b/i,
    category: "AI_HALLUCINATION",
    severity: "YELLOW",
    title: "Unsourced study reference",
    explanation: '"Studies show" without a citation is a common AI hallucination pattern.',
  },
  {
    id: "AH.STATISTICS_PROVE",
    pattern: /\bstatistics\s+prove\b/i,
    category: "AI_HALLUCINATION",
    severity: "YELLOW",
    title: "Unsourced statistics claim",
    explanation: '"Statistics prove" is rhetorical; cite the dataset and methodology or remove.',
  },
  {
    id: "AH.UNSOURCED_PERCENT",
    pattern: /\b\d{1,3}\s*%/,
    category: "AI_HALLUCINATION",
    severity: "YELLOW",
    title: "Percentage without source",
    explanation: "Numeric percentages must cite a source. Unsourced figures are common AI hallucinations.",
  },
];
