export type RiskCategory =
  | "LEGAL"
  | "REGULATORY_COMPLIANCE"
  | "MISLEADING_CLAIM"
  | "PRIVACY_CONFIDENTIALITY"
  | "COMMERCIAL"
  | "REPUTATION_CULTURAL"
  | "AI_HALLUCINATION";

export type RiskSeverity = "GREEN" | "YELLOW" | "RED" | "BLACK";

export interface Rule {
  id: string;
  pattern: RegExp;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  explanation: string;
}

export interface RuleHit {
  ruleId: string;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  escalationRequired: boolean;
}

export interface RiskAnalyzer {
  analyze(input: { text: string }): RuleHit[];
}
