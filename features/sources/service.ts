// sources service: deterministic retrieval and enrichment.
// Citation eligibility = APPROVED status. Excludes DEPRECATED / DISABLED.

import type {
  PolicySourceRecord,
  SourcesRepository,
  SourceUnitRecord,
} from "./repository";
import { prismaSourcesRepository } from "./repository";
import { CATEGORY_TO_UNIT_KEYS, expandWithDependencies } from "./retrieval";

export interface RetrievedUnit {
  unit: SourceUnitRecord;
  policySource: PolicySourceRecord;
}

export interface SourcesServiceDeps {
  sources: SourcesRepository;
}

async function enrich(
  units: SourceUnitRecord[],
  sources: SourcesRepository,
): Promise<RetrievedUnit[]> {
  const policyCache = new Map<string, PolicySourceRecord>();
  const out: RetrievedUnit[] = [];
  for (const unit of units) {
    let ps = policyCache.get(unit.policySourceId);
    if (!ps) {
      const fetched = await sources.findPolicySourceById(unit.policySourceId);
      if (!fetched) continue;
      ps = fetched;
      policyCache.set(unit.policySourceId, ps);
    }
    out.push({ unit, policySource: ps });
  }
  return out;
}

export function makeSourcesService(deps: SourcesServiceDeps) {
  const { sources } = deps;

  async function retrieveForUnitKeys(unitKeys: string[]): Promise<RetrievedUnit[]> {
    if (unitKeys.length === 0) return [];
    const seeds = (await sources.listSourceUnitsByKeys(unitKeys)).filter(
      (u) => u.approvalStatus === "APPROVED",
    );
    const expanded = await expandWithDependencies(seeds, sources);
    return enrich(expanded, sources);
  }

  async function retrieveForCategory(category: string): Promise<RetrievedUnit[]> {
    const unitKeys = CATEGORY_TO_UNIT_KEYS[category] ?? [];
    return retrieveForUnitKeys(unitKeys);
  }

  return { retrieveForUnitKeys, retrieveForCategory };
}

export const sourcesService = makeSourcesService({ sources: prismaSourcesRepository });
