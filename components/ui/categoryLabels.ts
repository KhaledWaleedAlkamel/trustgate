// Human-readable labels for RiskFinding categories.
//
// The underlying enum values (MISLEADING_CLAIM, AI_HALLUCINATION, ...) stay
// in the database, the audit log, and the analyzer code. Only the rendered
// surface uses these labels.

export const RISK_CATEGORY_LABEL: Record<string, string> = {
  MISLEADING_CLAIM: "Misleading claim",
  AI_HALLUCINATION: "AI source-grounding issue",
  COMMERCIAL: "Commercial commitment",
  PRIVACY_CONFIDENTIALITY: "Privacy / confidentiality",
  LEGAL: "Legal pre-review",
  REGULATORY_COMPLIANCE: "Regulatory issue",
  REPUTATION_CULTURAL: "Reputation / cultural risk",
};

export function riskCategoryLabel(category: string): string {
  return RISK_CATEGORY_LABEL[category] ?? category;
}
