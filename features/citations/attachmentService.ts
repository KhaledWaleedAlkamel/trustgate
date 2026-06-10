// Auto-attach approved SourceUnits to a freshly-created RiskFinding.
// Deterministic — uses sourcesService.retrieveForCategory, no embeddings, no network.
// SourceDependency expansion (cross-document allowed) happens inside sources.retrieveForCategory.

import type { CitationsRepository } from "./repository";
import type { RetrievedUnit } from "@/features/sources/service";

export interface CitationSourcesService {
  retrieveForCategory(category: string): Promise<RetrievedUnit[]>;
}

export interface AttachmentDeps {
  citations: CitationsRepository;
  sources: CitationSourcesService;
}

export interface FindingForAttachment {
  id: string;
  category: string;
}

export type AttachCitations = (finding: FindingForAttachment) => Promise<number>;

export async function attachCitationsForFinding(
  deps: AttachmentDeps,
  finding: FindingForAttachment,
): Promise<number> {
  const retrieved = await deps.sources.retrieveForCategory(finding.category);
  let attached = 0;
  for (const r of retrieved) {
    // sources.retrieveForCategory already excludes non-APPROVED units; we re-check
    // here so a custom or mis-wired sources implementation can never leak a
    // DEPRECATED or DISABLED unit into a citation.
    if (r.unit.approvalStatus !== "APPROVED") continue;
    await deps.citations.createForFinding({
      findingId: finding.id,
      sourceUnitId: r.unit.id,
    });
    attached += 1;
  }
  return attached;
}

export function makeAttachCitations(deps: AttachmentDeps): AttachCitations {
  return (finding) => attachCitationsForFinding(deps, finding);
}

export const noopAttachCitations: AttachCitations = async () => 0;
