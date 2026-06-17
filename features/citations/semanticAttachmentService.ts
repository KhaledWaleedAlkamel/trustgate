// Auto-attach approved SourceUnits to a freshly-created RiskFinding — semantic
// retrieval edition (Source Retrieval v2).
//
// Drop-in replacement for the v1 lexical attachmentService: same AttachCitations
// seam (finding -> count), so the composition root can swap engines without
// touching the analyze / ai-review services. The difference is the engine —
// here the flagged sentence is embedded and matched by cosine against the org's
// approved unit vectors (see features/sources/semanticRetrieval.ts), instead of
// the v1 category collapse-locks.
//
// Like v1, only PRIMARY units are persisted as flat FindingSourceCitation rows.
// CONTEXT / RELATED are deliberately NOT persisted yet — FindingSourceCitation
// has no role column, so flattening them would lose their grouping and pollute
// reports. (Tracked as the role-column follow-up in SEMANTIC_RETRIEVAL_DESIGN.)
//
// Org-scope + approval are enforced at the retrieval boundary: retrieveBundle
// only ever returns APPROVED + ACTIVE + in-org units for the finding's org.

import type { CitationsRepository } from "./repository";
import type { SemanticRetrievalService } from "@/features/sources/semanticRetrieval";
import { boostTopicsForCategory } from "@/lib/sources/categoryTopics";
import type { AttachCitations, FindingForAttachment } from "./attachmentService";

export interface SemanticAttachmentDeps {
  citations: CitationsRepository;
  retrieval: SemanticRetrievalService;
  // Retrieval tuning. k = bundle width; minScore = relevance floor (model- and
  // corpus-specific — see the calibrated demo value in retrieval-demo).
  k?: number;
  minScore?: number;
}

// The retrieval query is the flagged sentence (design §6 "the flagged
// sentence"); fall back to the finding's title + reason when a rule produced no
// matched span, so the finding is never left uncited for lack of a quote.
function queryTextFor(finding: FindingForAttachment): string {
  const flagged = (finding.matchedText ?? "").trim();
  if (flagged) return flagged;
  return [finding.title ?? "", finding.reason ?? ""]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ");
}

export async function attachSemanticCitationsForFinding(
  deps: SemanticAttachmentDeps,
  finding: FindingForAttachment,
): Promise<number> {
  const text = queryTextFor(finding);
  if (!text) return 0;

  const bundle = await deps.retrieval.retrieveBundle({
    organizationId: finding.organizationId,
    text,
    k: deps.k,
    minScore: deps.minScore,
    // Hybrid: a rule finding carries a category, so nudge its known-relevant
    // articles up the ranking. Unknown category => [] => purely semantic.
    boostTopics: boostTopicsForCategory(finding.category),
  });

  let attached = 0;
  for (const unit of bundle.primary) {
    await deps.citations.createForFinding({
      findingId: finding.id,
      sourceUnitId: unit.unitId,
    });
    attached += 1;
  }
  return attached;
}

export function makeSemanticAttachCitations(
  deps: SemanticAttachmentDeps,
): AttachCitations {
  return (finding) => attachSemanticCitationsForFinding(deps, finding);
}
