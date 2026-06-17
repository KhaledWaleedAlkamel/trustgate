// In-memory SemanticRetrievalRepository built from the real 43-article PDPL
// golden fixture, embedded with the lexical embedder. No DB, no install.
//
// This is the backing the live demo page uses so you can test retrieval in the
// app before wiring the real fastembed + pgvector path. Repealed units (e.g.
// Article 32) are excluded so they never surface. Org scoping is a no-op here
// (single demo tenant) — the production Prisma repo enforces it for real.

import { IngestionDocumentDraftSchema } from "../contract";
import { PDPL_DRAFT } from "./pdpl";
import {
  buildLexicalEmbedder,
  type CorpusEmbedder,
} from "@/lib/sources/lexicalEmbedder";
import {
  makeSemanticRetrieval,
  type RetrievalEdge,
  type RetrievalUnit,
  type SemanticRetrievalRepository,
  type SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";

interface InternalEdge extends RetrievalEdge {
  fromId: string;
}

function build(embedder: CorpusEmbedder) {
  const parsed = IngestionDocumentDraftSchema.parse(PDPL_DRAFT);

  // id == unitKey keeps the edge graph trivially resolvable.
  const units: RetrievalUnit[] = parsed.units
    .filter((u) => u.lifecycleStatus === "ACTIVE")
    .map((u) => ({
      id: u.unitKey,
      unitKey: u.unitKey,
      unitLabel: u.unitLabel,
      title: u.title,
      text: u.text,
      legalWeight: u.legalWeight,
      topicTags: u.topicTags,
      isGlobalContext: u.isGlobalContext,
      sourceName: parsed.name,
      embedding: embedder.embedSync(
        [u.title, u.text, u.topicTags.join(" ")].join(" "),
      ),
    }));

  const byId = new Map(units.map((u) => [u.id, u]));

  const edges: InternalEdge[] = [];
  for (const u of parsed.units) {
    for (const dep of u.dependencies) {
      if (dep.crossDoc) continue;
      edges.push({ fromId: u.unitKey, toUnitId: dep.toUnitKey, relation: dep.relation });
    }
  }

  return { units, byId, edges };
}

// Corpus text used to fit the TF-IDF weights. Units and queries are embedded
// with this same instance so they share the IDF space.
function corpusTexts(): string[] {
  const parsed = IngestionDocumentDraftSchema.parse(PDPL_DRAFT);
  return parsed.units
    .filter((u) => u.lifecycleStatus === "ACTIVE")
    .map((u) => [u.title, u.text, u.topicTags.join(" ")].join(" "));
}

export function makePdplDemoRepo(
  embedder: CorpusEmbedder,
): SemanticRetrievalRepository {
  const { units, byId, edges } = build(embedder);
  return {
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
}

// Ready-to-use retrieval engine over the real PDPL fixture. The page and the
// integration test both use this, so they exercise the identical stack.
export function makePdplDemoRetrieval(): SemanticRetrievalService {
  const embedder = buildLexicalEmbedder(corpusTexts());
  const repo = makePdplDemoRepo(embedder);
  return makeSemanticRetrieval({ embedder, repo });
}
