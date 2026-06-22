// Prisma-backed implementations of the ingestion + semantic-retrieval repository
// interfaces. The orchestration logic (persistence.ts, semanticRetrieval.ts) is
// already unit-tested against in-memory fakes; these are the thin DB adapters,
// verified by the seed + an end-to-end smoke test.
//
// Embeddings are stored as a plain Float[] column (no pgvector); cosine is
// computed in-process over the approved+active candidate set.

import { prisma } from "@/lib/db/prisma";
import {
  makeSemanticRetrieval,
  type SemanticRetrievalRepository,
  type SemanticRetrievalService,
} from "@/features/sources/semanticRetrieval";
import { makeTranslatingEmbedder } from "@/lib/sources/translatingEmbedder";
import { makeDefaultQueryTranslator } from "@/lib/sources/queryTranslation";
import type {
  CreateDependencyArgs,
  CreatePolicySourceArgs,
  CreateUnitArgs,
  IngestionRepository,
  PersistedUnit,
} from "./persistence";

export const prismaIngestionRepository: IngestionRepository = {
  async findPolicySourceByKeyInOrg(organizationId, sourceKey) {
    return prisma.policySource.findUnique({
      where: { organizationId_sourceKey: { organizationId, sourceKey } },
      select: { id: true },
    });
  },

  async createPolicySource(args: CreatePolicySourceArgs) {
    return prisma.policySource.create({
      data: {
        organizationId: args.organizationId,
        sourceKey: args.sourceKey,
        name: args.name,
        jurisdiction: args.jurisdiction ?? null,
        publisher: args.publisher ?? null,
        version: args.version ?? null,
        effectiveDate: args.effectiveDate ? new Date(args.effectiveDate) : null,
        sourceUrl: args.sourceUrl ?? null,
        profile: (args.profile ?? undefined) as object | undefined,
      },
      select: { id: true },
    });
  },

  async createUnit(args: CreateUnitArgs): Promise<PersistedUnit> {
    const created = await prisma.sourceUnit.create({
      data: {
        policySourceId: args.policySourceId,
        unitKey: args.unitKey,
        unitLabel: args.unitLabel,
        title: args.title,
        text: args.text,
        titleAr: args.titleAr ?? null,
        textAr: args.textAr ?? null,
        unitType: args.unitType,
        legalWeight: args.legalWeight,
        topicTags: args.topicTags,
        isGlobalContext: args.isGlobalContext,
        lifecycleStatus: args.lifecycleStatus,
        pageStart: args.pageStart ?? null,
        pageEnd: args.pageEnd ?? null,
        approvalStatus: "DRAFT",
        embedding: [],
      },
      select: { id: true },
    });
    return {
      id: created.id,
      organizationId: args.organizationId,
      policySourceId: args.policySourceId,
      sourceKey: args.sourceKey,
      unitKey: args.unitKey,
      approvalStatus: "DRAFT",
      lifecycleStatus: args.lifecycleStatus,
    };
  },

  async createDependency(args: CreateDependencyArgs) {
    await prisma.sourceDependency.create({
      data: {
        fromUnitId: args.fromUnitId,
        toUnitId: args.toUnitId,
        relationType: args.relationType,
        origin: args.origin,
        note: args.note ?? null,
      },
    });
  },

  async listUnitsBySourceInOrg(organizationId, sourceKey) {
    const units = await prisma.sourceUnit.findMany({
      where: { policySource: { organizationId, sourceKey } },
      select: {
        id: true,
        policySourceId: true,
        unitKey: true,
        approvalStatus: true,
        lifecycleStatus: true,
      },
    });
    return units.map((u) => ({
      id: u.id,
      organizationId,
      policySourceId: u.policySourceId,
      sourceKey,
      unitKey: u.unitKey,
      approvalStatus: u.approvalStatus as PersistedUnit["approvalStatus"],
      lifecycleStatus: u.lifecycleStatus as PersistedUnit["lifecycleStatus"],
    }));
  },

  async setUnitApproval(unitId, status) {
    await prisma.sourceUnit.update({
      where: { id: unitId },
      data: { approvalStatus: status },
    });
  },
};

export const prismaSemanticRetrievalRepository: SemanticRetrievalRepository = {
  async listCandidateUnitsInOrg(organizationId) {
    const units = await prisma.sourceUnit.findMany({
      where: {
        approvalStatus: "APPROVED",
        lifecycleStatus: "ACTIVE",
        policySource: { organizationId },
      },
      include: { policySource: { select: { name: true } } },
    });
    return units
      .filter((u) => u.embedding.length > 0) // not embedded yet → not retrievable
      .map((u) => ({
        id: u.id,
        unitKey: u.unitKey,
        unitLabel: u.unitLabel,
        title: u.title,
        text: u.text,
        titleAr: u.titleAr,
        textAr: u.textAr,
        legalWeight: u.legalWeight,
        topicTags: u.topicTags,
        isGlobalContext: u.isGlobalContext,
        embedding: u.embedding,
        sourceName: u.policySource.name,
      }));
  },

  async listOutgoingDependencies(fromUnitId) {
    const deps = await prisma.sourceDependency.findMany({
      where: { fromUnitId },
      select: { toUnitId: true, relationType: true },
    });
    return deps.map((d) => ({ toUnitId: d.toUnitId, relation: d.relationType }));
  },

  async findCandidateUnitByIdInOrg(unitId, organizationId) {
    const u = await prisma.sourceUnit.findFirst({
      where: {
        id: unitId,
        approvalStatus: "APPROVED",
        lifecycleStatus: "ACTIVE",
        policySource: { organizationId },
      },
      include: { policySource: { select: { name: true } } },
    });
    if (!u || u.embedding.length === 0) return null;
    return {
      id: u.id,
      unitKey: u.unitKey,
      unitLabel: u.unitLabel,
      title: u.title,
      text: u.text,
      titleAr: u.titleAr,
      textAr: u.textAr,
      legalWeight: u.legalWeight,
      topicTags: u.topicTags,
      isGlobalContext: u.isGlobalContext,
      embedding: u.embedding,
      sourceName: u.policySource.name,
    };
  },
};

// DB-backed semantic retrieval engine: fastembed for the query, Postgres for the
// units. Memoized by the caller (the model loads once).
//
// fastembed (onnxruntime, native .node) is imported DYNAMICALLY so that modules
// which only reference makeDbSemanticRetrieval / lazyDbSemanticRetrieval at the
// composition root (reviews & ai-review services) do not pull onnxruntime into
// their static import graph — keeping it out of the test suite, per the
// embedder-isolation invariant in lib/sources/fastembedEmbedder.ts.
export async function makeDbSemanticRetrieval(): Promise<SemanticRetrievalService> {
  const { createFastembedEmbedder } = await import("@/lib/sources/fastembedEmbedder");
  // The English-only bge model is wrapped with the Arabic-input bridge: an Arabic
  // query is translated to English before embedding so it can match the English
  // corpus. English queries pass straight through; translation failure falls back
  // to the raw text. Only the query path is wrapped — document embedding (seed)
  // stays English-only. See lib/sources/translatingEmbedder.
  const base = await createFastembedEmbedder();
  const embedder = makeTranslatingEmbedder({
    base,
    translate: makeDefaultQueryTranslator(),
  });
  return makeSemanticRetrieval({ embedder, repo: prismaSemanticRetrievalRepository });
}

// A SemanticRetrievalService that defers loading fastembed until the first
// retrieval. This lets synchronous composition roots (reviews/ai-review
// services) inject a semantic engine at module-eval without pulling onnxruntime
// into the import graph (or the test suite). The heavy model loads once, on the
// first real review, and is memoized for the process lifetime.
export function lazyDbSemanticRetrieval(): SemanticRetrievalService {
  let enginePromise: Promise<SemanticRetrievalService> | null = null;
  const engine = () => (enginePromise ??= makeDbSemanticRetrieval());
  return {
    async retrieveBundle(input) {
      return (await engine()).retrieveBundle(input);
    },
  };
}
