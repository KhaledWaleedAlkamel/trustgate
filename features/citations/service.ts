// Citations service: attach SourceUnits to RiskFindings and return enriched output
// including document name, unit label, title, and page range.

import type { SourcesRepository } from "@/features/sources/repository";
import { prismaSourcesRepository } from "@/features/sources/repository";
import type { CitationsRepository, CreateCitationInput } from "./repository";
import { prismaCitationsRepository } from "./repository";
import type { EnrichedCitation } from "./types";

export interface CitationsServiceDeps {
  citations: CitationsRepository;
  sources: SourcesRepository;
}

export function makeCitationsService(deps: CitationsServiceDeps) {
  const { citations, sources } = deps;

  return {
    async attach(input: CreateCitationInput) {
      return citations.createForFinding(input);
    },

    async listForFinding(findingId: string): Promise<EnrichedCitation[]> {
      const raw = await citations.listByFinding(findingId);
      const out: EnrichedCitation[] = [];
      for (const c of raw) {
        const unit = await sources.findSourceUnitById(c.sourceUnitId);
        if (!unit) continue;
        const policySource = await sources.findPolicySourceById(unit.policySourceId);
        if (!policySource) continue;
        out.push({
          id: c.id,
          findingId: c.findingId,
          sourceUnitId: c.sourceUnitId,
          quote: c.quote,
          relevanceNote: c.relevanceNote,
          createdAt: c.createdAt,
          unit,
          policySource,
        });
      }
      return out;
    },
  };
}

export const citationsService = makeCitationsService({
  citations: prismaCitationsRepository,
  sources: prismaSourcesRepository,
});
