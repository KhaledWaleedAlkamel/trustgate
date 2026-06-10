import type { RiskCategory, RiskSeverity } from "@/features/risk-rules/types";

export type { RiskCategory, RiskSeverity };

export interface RiskFindingRecord {
  id: string;
  reviewRequestId: string;
  claimId: string | null;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  evidence: string | null;
  escalationRequired: boolean;
  createdAt: Date;
}

export interface CreateFindingInput {
  reviewRequestId: string;
  claimId?: string | null;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  evidence?: string | null;
  escalationRequired: boolean;
}
