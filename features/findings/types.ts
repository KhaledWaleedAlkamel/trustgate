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
  // Deterministic rule-derived metadata. v1 only set by the PDPL Article 10
  // purpose-change rule. Always re-parsed via Zod before rendering. Typed
  // as `unknown` here to force a parse at the boundary.
  metadata: unknown | null;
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
  metadata?: unknown | null;
}
