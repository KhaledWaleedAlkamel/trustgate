import type { SourcesRepository } from "../repository";
import {
  ECL_ARTICLES,
  ECL_NAME,
  ECL_PROFILE,
  ECL_SOURCE_KEY,
} from "./ecommerceLawArticles";

export interface SeedDeps {
  sources: SourcesRepository;
}

interface DepSeed {
  fromKey: string;
  toKey: string;
  relationType: string;
}

const ECL_DEPENDENCIES: DepSeed[] = [
  { fromKey: "ECL_ARTICLE_5", toKey: "ECL_ARTICLE_1", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_10", toKey: "ECL_ARTICLE_1", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_11", toKey: "ECL_ARTICLE_1", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_11", toKey: "ECL_ARTICLE_10", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_12", toKey: "ECL_ARTICLE_10", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_12", toKey: "ECL_ARTICLE_11", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_12", toKey: "ECL_ARTICLE_18", relationType: "DEPENDS_ON" },
  { fromKey: "ECL_ARTICLE_14", toKey: "ECL_ARTICLE_13", relationType: "RELATED_TO" },
];

export async function seedECommerceLaw(
  deps: SeedDeps,
  organizationId: string,
) {
  const policySource = await deps.sources.createPolicySource({
    organizationId,
    sourceKey: ECL_SOURCE_KEY,
    name: ECL_NAME,
    jurisdiction: "SA",
    publisher: "Ministry of Commerce (KSA)",
    profile: ECL_PROFILE,
  });

  const idByKey = new Map<string, string>();
  for (const a of ECL_ARTICLES) {
    const unitKey = `ECL_ARTICLE_${a.num}`;
    const created = await deps.sources.createSourceUnit({
      policySourceId: policySource.id,
      unitKey,
      unitLabel: `Article ${a.num}`,
      title: a.title,
      text: `(Placeholder text for ${unitKey} — actual text loaded via ingestion review.)`,
      unitType: a.unitType ?? "ARTICLE",
      legalWeight: a.legalWeight ?? "BINDING",
      pageStart: a.pageStart ?? null,
      pageEnd: a.pageEnd ?? null,
      topicTags: a.topicTags ?? [],
      isGlobalContext: a.isGlobalContext ?? false,
      approvalStatus: "APPROVED",
    });
    idByKey.set(unitKey, created.id);
  }

  for (const dep of ECL_DEPENDENCIES) {
    const fromId = idByKey.get(dep.fromKey);
    const toId = idByKey.get(dep.toKey);
    if (!fromId || !toId) continue;
    await deps.sources.createSourceDependency({
      fromUnitId: fromId,
      toUnitId: toId,
      relationType: dep.relationType,
    });
  }

  return { policySource, unitIdByKey: idByKey };
}
