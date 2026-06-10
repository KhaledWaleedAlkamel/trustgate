export type SourceApprovalStatus = "DRAFT" | "APPROVED" | "DEPRECATED" | "DISABLED";

export type UnitType =
  | "ARTICLE"
  | "SECTION"
  | "CHAPTER"
  | "CLAUSE"
  | "DEFINITIONS"
  | "EXAMPLE"
  | "EXCEPTION"
  | "CONTROL"
  | "PARAGRAPH_GROUP"
  | "COMBINED_UNIT"
  | "CROSS_LAW_CONTEXT";

export type LegalWeight =
  | "BINDING"
  | "INTERPRETIVE"
  | "ILLUSTRATIVE"
  | "INTERNAL_POLICY"
  | "CONTEXT_ONLY";

export type DependencyRelation =
  | "DEFINES"
  | "DEPENDS_ON"
  | "EXCEPTION_TO"
  | "PENALTY_FOR"
  | "RELATED_TO"
  | "CONTEXT_FOR"
  | "CROSS_REFERENCES";

export interface DocumentProfile {
  sourceType: string;
  structureType: string;
  defaultUnitType: string;
  hasChapters: boolean;
  hasDefinitions: boolean;
  hasExamples: boolean;
  dependencyStrategy: string;
  citationStyle: string;
  governingTextNote?: string;
  profileNotes?: string;
}
