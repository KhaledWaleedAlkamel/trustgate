// Real semantic retrieval over the 43-article PDPL fixture, backed by the local
// fastembed model. Async (model load + document embedding happen once). The demo
// page memoizes the returned service. NOT imported by the test suite.

import { IngestionDocumentDraftSchema } from "../contract";
import { PDPL_DRAFT } from "./pdpl";
import { createFastembedEmbedder } from "@/lib/sources/fastembedEmbedder";
import {
  makeSemanticRetrieval,
  type RetrievalEdge,
  type RetrievalUnit,
  type SemanticRetrievalRepository,
  type SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";

export async function makePdplFastembedRetrieval(): Promise<SemanticRetrievalService> {
  const embedder = await createFastembedEmbedder();
  const parsed = IngestionDocumentDraftSchema.parse(PDPL_DRAFT);
  const active = parsed.units.filter((u) => u.lifecycleStatus === "ACTIVE");

  const vectors = await embedder.embedDocuments(
    active.map((u) => [u.title, u.text, u.topicTags.join(" ")].join(" ")),
  );

  const units: RetrievalUnit[] = active.map((u, i) => ({
    id: u.unitKey,
    unitKey: u.unitKey,
    unitLabel: u.unitLabel,
    title: u.title,
    text: u.text,
    legalWeight: u.legalWeight,
    topicTags: u.topicTags,
    isGlobalContext: u.isGlobalContext,
    sourceName: parsed.name,
    embedding: vectors[i],
  }));
  const byId = new Map(units.map((u) => [u.id, u]));

  const edges: Array<{ fromId: string } & RetrievalEdge> = [];
  for (const u of parsed.units) {
    for (const dep of u.dependencies) {
      if (dep.crossDoc) continue;
      edges.push({ fromId: u.unitKey, toUnitId: dep.toUnitKey, relation: dep.relation });
    }
  }

  const repo: SemanticRetrievalRepository = {
    async listCandidateUnitsInOrg() {
      return units;
    },
    async listOutgoingDependencies(fromUnitId: string) {
      return edges
        .filter((e) => e.fromId === fromUnitId)
        .map(({ toUnitId, relation }) => ({ toUnitId, relation }));
    },
    async findCandidateUnitByIdInOrg(unitId: string) {
      return byId.get(unitId) ?? null;
    },
  };

  return makeSemanticRetrieval({ embedder, repo });
}
