// Semantic retrieval — the plausible-bundle engine.
//
// Given input text (an ad/announcement, or a flagged sentence), return a small
// bundle of related source units: the semantically-closest articles as
// primaries, plus the context/related articles their dependency edges pull in.
// This deliberately favours a plausible cluster (~5 articles) over a single
// pinpoint hit. See docs/SEMANTIC_RETRIEVAL_DESIGN.md.
//
// Selection is semantic (cosine over embeddings) with a soft legal-weight tie
// break. The cited TEXT is always the stored, human-verified unit text — the
// flexibility is in *which* articles, never in the wording.
//
// Pure given an Embedder + repository. The repository returns only APPROVED +
// ACTIVE + in-org units, so the approval gate and org-scope are enforced at the
// retrieval boundary. At ~500 units, similarity is computed in-process; no
// external vector database is needed.

import { cosineSimilarity, type Embedder } from "@/lib/sources/embedding";

export interface RetrievalUnit {
  id: string;
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  titleAr?: string | null;
  textAr?: string | null;
  legalWeight: string;
  topicTags: string[];
  isGlobalContext: boolean;
  embedding: number[];
  sourceName: string;
}

export interface RetrievalEdge {
  toUnitId: string;
  relation: string;
}

export interface SemanticRetrievalRepository {
  // APPROVED + ACTIVE + in-org, each carrying its embedding.
  listCandidateUnitsInOrg(organizationId: string): Promise<RetrievalUnit[]>;
  listOutgoingDependencies(fromUnitId: string): Promise<RetrievalEdge[]>;
  // APPROVED + ACTIVE + in-org, or null — so expansion cannot pull a DRAFT /
  // cross-org / out-of-force unit into the bundle.
  findCandidateUnitByIdInOrg(unitId: string, organizationId: string): Promise<RetrievalUnit | null>;
}

export interface SemanticRetrievalInput {
  organizationId: string;
  text: string;
  k?: number;
  // Minimum total score for a unit to count as a candidate. Below this, the
  // text is treated as having no relevant source — an empty bundle, i.e. "no
  // likely violation". Calibrate per embedder; 0 (default) disables the gate.
  minScore?: number;
  // Soft deterministic boost (the hybrid's deterministic half): units whose
  // topicTags intersect this set get a small bump, nudging known-relevant
  // articles up the cosine ranking for a categorized finding. Empty/omitted =
  // purely semantic (open-ended / Arabic queries). See lib/sources/categoryTopics.
  boostTopics?: string[];
}

export type CitationRole = "PRIMARY" | "CONTEXT" | "RELATED";

export interface RetrievedUnit {
  role: CitationRole;
  score: number;
  // The DB SourceUnit id. This is what FindingSourceCitation.sourceUnitId
  // references, so it is required to attach a bundle to a finding in the real
  // review flow (not just the demo). Sourced from RetrievalUnit.id.
  unitId: string;
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  titleAr?: string | null;
  textAr?: string | null;
  sourceName: string;
  legalWeight: string;
  isGlobalContext: boolean;
}

export interface RetrievalBundle {
  primary: RetrievedUnit[];
  context: RetrievedUnit[];
  related: RetrievedUnit[];
}

const DEFAULT_K = 5;

// Soft category boost (hybrid). Small relative to the cosine range so a strong
// semantic match always outranks a weakly-matched but topic-tagged unit — i.e.
// it nudges, it does not lock (we deliberately did NOT re-create v1's collapse
// locks). Larger than WEIGHT_PRIOR so it can decide a near-tie.
const CATEGORY_BOOST = 0.1;

// Soft prior so a binding rule outranks context-only text on a cosine tie.
// Kept small (<< cosine range) so semantic closeness dominates selection.
const WEIGHT_PRIOR: Record<string, number> = {
  BINDING: 0.05,
  INTERPRETIVE: 0.03,
  INTERNAL_POLICY: 0.02,
  ILLUSTRATIVE: 0.01,
  CONTEXT_ONLY: 0,
};

const REQUIRED_CONTEXT_RELATIONS = new Set(["DEFINES", "DEPENDS_ON", "CONTEXT_FOR"]);

function weightPrior(weight: string): number {
  return WEIGHT_PRIOR[weight] ?? 0;
}

function toRetrieved(unit: RetrievalUnit, role: CitationRole, score: number): RetrievedUnit {
  return {
    role,
    score,
    unitId: unit.id,
    unitKey: unit.unitKey,
    unitLabel: unit.unitLabel,
    title: unit.title,
    text: unit.text,
    titleAr: unit.titleAr,
    textAr: unit.textAr,
    sourceName: unit.sourceName,
    legalWeight: unit.legalWeight,
    isGlobalContext: unit.isGlobalContext,
  };
}

export function makeSemanticRetrieval(deps: {
  embedder: Embedder;
  repo: SemanticRetrievalRepository;
}) {
  const { embedder, repo } = deps;

  return {
    async retrieveBundle(input: SemanticRetrievalInput): Promise<RetrievalBundle> {
      const k = input.k ?? DEFAULT_K;
      const queryVec = await embedder.embed(input.text);

      const candidates = await repo.listCandidateUnitsInOrg(input.organizationId);

      // Score = cosine + soft weight prior. Keep only units with real semantic
      // overlap (cosine > 0) and above the relevance floor — below the floor the
      // text has no relevant source (no likely violation), so it is gated out.
      const minScore = input.minScore ?? 0;
      const boostTopics =
        input.boostTopics && input.boostTopics.length > 0 ? new Set(input.boostTopics) : null;
      const scored = candidates
        .map((unit) => {
          const cosine = cosineSimilarity(queryVec, unit.embedding);
          const boost =
            boostTopics && unit.topicTags.some((t) => boostTopics.has(t)) ? CATEGORY_BOOST : 0;
          return {
            unit,
            cosine,
            total: cosine + weightPrior(unit.legalWeight) + boost,
          };
        })
        .filter((s) => s.cosine > 0 && s.total >= minScore);

      scored.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.unit.unitKey.localeCompare(b.unit.unitKey); // deterministic
      });

      const primaries = scored.slice(0, k);
      const primaryIds = new Set(primaries.map((s) => s.unit.id));

      // Expand dependencies into context / related, with primary > context >
      // related precedence and de-duplication.
      const contextById = new Map<string, RetrievalUnit>();
      const relatedById = new Map<string, RetrievalUnit>();

      // Global context (e.g. the definitions article) rides along with any
      // citation — reviewers should never see a rule without the terms it uses.
      // Included only when there is at least one primary.
      if (primaries.length > 0) {
        for (const unit of candidates) {
          if (!unit.isGlobalContext) continue;
          if (primaryIds.has(unit.id)) continue;
          contextById.set(unit.id, unit);
        }
      }

      for (const { unit } of primaries) {
        const edges = await repo.listOutgoingDependencies(unit.id);
        for (const edge of edges) {
          if (primaryIds.has(edge.toUnitId)) continue;
          const isContext = REQUIRED_CONTEXT_RELATIONS.has(edge.relation);
          if (!isContext && contextById.has(edge.toUnitId)) continue;
          const target = await repo.findCandidateUnitByIdInOrg(edge.toUnitId, input.organizationId);
          if (!target) continue; // not APPROVED / ACTIVE / in-org
          if (isContext) {
            relatedById.delete(target.id); // promote related -> context
            contextById.set(target.id, target);
          } else if (!contextById.has(target.id)) {
            relatedById.set(target.id, target);
          }
        }
      }

      const scoreFor = (unit: RetrievalUnit) => cosineSimilarity(queryVec, unit.embedding);

      return {
        primary: primaries.map((s) => toRetrieved(s.unit, "PRIMARY", s.total)),
        context: Array.from(contextById.values()).map((u) =>
          toRetrieved(u, "CONTEXT", scoreFor(u)),
        ),
        related: Array.from(relatedById.values()).map((u) =>
          toRetrieved(u, "RELATED", scoreFor(u)),
        ),
      };
    },
  };
}

export type SemanticRetrievalService = ReturnType<typeof makeSemanticRetrieval>;
