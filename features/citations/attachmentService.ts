// Auto-attach approved SourceUnits to a freshly-created RiskFinding.
//
// Uses the org-scoped Source Retrieval v1 service (citationRetrieval). Only
// primarySourceUnits are persisted as flat FindingSourceCitation rows.
// requiredContextUnits and relatedUnits are intentionally NOT persisted yet —
// the FindingSourceCitation schema has no CitationRole column, so persisting
// context/related as flat rows would lose their grouping and pollute reports.
//
// Deterministic — no embeddings, no AI provider, no network.

import type { CitationsRepository } from "./repository";
import type {
  CitationRetrievalService,
  RetrievedUnit,
} from "@/features/sources/citationRetrieval";

export interface AttachmentDeps {
  citations: CitationsRepository;
  retrieval: CitationRetrievalService;
}

export interface FindingForAttachment {
  id: string;
  category: string;
  organizationId: string;
  reviewMode: string;
  title?: string | null;
  reason?: string | null;
  matchedText?: string | null;
}

export type AttachCitations = (finding: FindingForAttachment) => Promise<number>;

export async function attachCitationsForFinding(
  deps: AttachmentDeps,
  finding: FindingForAttachment,
): Promise<number> {
  const bundle = await deps.retrieval.retrieveCitationsForFinding({
    organizationId: finding.organizationId,
    reviewMode: finding.reviewMode,
    findingCategory: finding.category,
    findingTitle: finding.title ?? "",
    findingReason: finding.reason ?? "",
    matchedText: finding.matchedText ?? "",
  });

  let attached = 0;
  for (const r of bundle.primarySourceUnits) {
    // Defensive: the retrieval service already filters to APPROVED and to the
    // caller's organization, but we re-check both invariants so a custom or
    // mis-wired implementation can never leak a non-APPROVED or cross-org
    // unit into a flat citation row.
    if (!isPersistable(r, finding.organizationId)) continue;
    await deps.citations.createForFinding({
      findingId: finding.id,
      sourceUnitId: r.unit.id,
    });
    attached += 1;
  }
  return attached;
}

function isPersistable(r: RetrievedUnit, organizationId: string): boolean {
  if (r.unit.approvalStatus !== "APPROVED") return false;
  if (r.policySource.organizationId !== organizationId) return false;
  return true;
}

export function makeAttachCitations(deps: AttachmentDeps): AttachCitations {
  return (finding) => attachCitationsForFinding(deps, finding);
}

export const noopAttachCitations: AttachCitations = async () => 0;
