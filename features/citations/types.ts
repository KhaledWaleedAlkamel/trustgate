import type { PolicySourceRecord, SourceUnitRecord } from "@/features/sources/repository";

export interface CitationRecord {
  id: string;
  findingId: string;
  sourceUnitId: string;
  quote: string | null;
  relevanceNote: string | null;
  createdAt: Date;
}

export interface CreateCitationInput {
  findingId: string;
  sourceUnitId: string;
  quote?: string | null;
  relevanceNote?: string | null;
}

export interface EnrichedCitation {
  id: string;
  findingId: string;
  sourceUnitId: string;
  quote: string | null;
  relevanceNote: string | null;
  createdAt: Date;
  unit: SourceUnitRecord;
  policySource: PolicySourceRecord;
}
