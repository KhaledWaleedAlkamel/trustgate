// Deterministic, document-profile-aware retrieval.
// Step 7 maps risk categories to explicit ECL unit keys.
// Dependencies of types DEPENDS_ON / DEFINES / CONTEXT_FOR expand the bundle.

import type { SourceDependencyRecord, SourceUnitRecord, SourcesRepository } from "./repository";

export const CATEGORY_TO_UNIT_KEYS: Record<string, string[]> = {
  MISLEADING_CLAIM: [
    "ECL_ARTICLE_10",
    "ECL_ARTICLE_11",
    "ECL_ARTICLE_12",
    "ECL_ARTICLE_18",
  ],
  PRIVACY_CONFIDENTIALITY: ["ECL_ARTICLE_5"],
  COMMERCIAL: ["ECL_ARTICLE_13", "ECL_ARTICLE_14"],
};

const EXPAND_RELATIONS = new Set<string>(["DEPENDS_ON", "DEFINES", "CONTEXT_FOR"]);

export function isExpansionRelation(rel: SourceDependencyRecord["relationType"]): boolean {
  return EXPAND_RELATIONS.has(rel);
}

function isUsable(u: SourceUnitRecord): boolean {
  return u.approvalStatus === "APPROVED";
}

export async function expandWithDependencies(
  seeds: SourceUnitRecord[],
  sources: SourcesRepository,
): Promise<SourceUnitRecord[]> {
  const byId = new Map<string, SourceUnitRecord>();
  for (const s of seeds) if (isUsable(s)) byId.set(s.id, s);

  const queue: SourceUnitRecord[] = [...byId.values()];
  while (queue.length > 0) {
    const u = queue.shift()!;
    const deps = await sources.listOutgoingDependencies(u.id);
    for (const d of deps) {
      if (!isExpansionRelation(d.relationType)) continue;
      if (byId.has(d.toUnitId)) continue;
      const target = await sources.findSourceUnitById(d.toUnitId);
      if (!target || !isUsable(target)) continue;
      byId.set(target.id, target);
      queue.push(target);
    }
  }
  return Array.from(byId.values());
}
