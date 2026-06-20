import { prisma } from "@/lib/db/prisma";
import type {
  DependencyRelation,
  DocumentProfile,
  LegalWeight,
  SourceApprovalStatus,
  UnitType,
} from "./types";

export interface PolicySourceRecord {
  id: string;
  organizationId: string;
  sourceKey: string;
  name: string;
  jurisdiction: string | null;
  publisher: string | null;
  version: string | null;
  effectiveDate: Date | null;
  sourceUrl: string | null;
  profile: DocumentProfile | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SourceUnitRecord {
  id: string;
  policySourceId: string;
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  unitType: UnitType | string;
  legalWeight: LegalWeight | string;
  pageStart: number | null;
  pageEnd: number | null;
  topicTags: string[];
  isGlobalContext: boolean;
  approvalStatus: SourceApprovalStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface SourceDependencyRecord {
  id: string;
  fromUnitId: string;
  toUnitId: string;
  relationType: DependencyRelation | string;
  note: string | null;
  createdAt: Date;
}

export interface CreatePolicySourceInput {
  organizationId: string;
  sourceKey: string;
  name: string;
  jurisdiction?: string | null;
  publisher?: string | null;
  version?: string | null;
  effectiveDate?: Date | null;
  sourceUrl?: string | null;
  profile?: DocumentProfile | null;
}

export interface CreateSourceUnitInput {
  policySourceId: string;
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  unitType: UnitType | string;
  legalWeight: LegalWeight | string;
  pageStart?: number | null;
  pageEnd?: number | null;
  topicTags?: string[];
  isGlobalContext?: boolean;
  approvalStatus?: SourceApprovalStatus;
}

export interface CreateSourceDependencyInput {
  fromUnitId: string;
  toUnitId: string;
  relationType: DependencyRelation | string;
  note?: string | null;
}

export interface SourcesRepository {
  createPolicySource(input: CreatePolicySourceInput): Promise<PolicySourceRecord>;
  createSourceUnit(input: CreateSourceUnitInput): Promise<SourceUnitRecord>;
  createSourceDependency(input: CreateSourceDependencyInput): Promise<SourceDependencyRecord>;

  findPolicySourceById(id: string): Promise<PolicySourceRecord | null>;
  findPolicySourceByKeyInOrg(
    organizationId: string,
    sourceKey: string,
  ): Promise<PolicySourceRecord | null>;
  findSourceUnitById(id: string): Promise<SourceUnitRecord | null>;
  findSourceUnitByKey(policySourceId: string, unitKey: string): Promise<SourceUnitRecord | null>;
  listSourceUnitsByKeys(unitKeys: string[]): Promise<SourceUnitRecord[]>;
  listOutgoingDependencies(fromUnitId: string): Promise<SourceDependencyRecord[]>;
}

export const prismaSourcesRepository: SourcesRepository = {
  async createPolicySource(input) {
    return (await prisma.policySource.create({
      data: {
        ...input,
        profile: (input.profile ?? undefined) as unknown as object | undefined,
      },
    })) as unknown as PolicySourceRecord;
  },
  async createSourceUnit(input) {
    return prisma.sourceUnit.create({
      data: {
        policySourceId: input.policySourceId,
        unitKey: input.unitKey,
        unitLabel: input.unitLabel,
        title: input.title,
        text: input.text,
        unitType: input.unitType,
        legalWeight: input.legalWeight,
        pageStart: input.pageStart ?? null,
        pageEnd: input.pageEnd ?? null,
        topicTags: input.topicTags ?? [],
        isGlobalContext: input.isGlobalContext ?? false,
        approvalStatus: input.approvalStatus ?? "APPROVED",
      },
    });
  },
  async createSourceDependency(input) {
    return prisma.sourceDependency.create({ data: input });
  },
  async findPolicySourceById(id) {
    return (await prisma.policySource.findUnique({ where: { id } })) as unknown as
      | PolicySourceRecord
      | null;
  },
  async findPolicySourceByKeyInOrg(organizationId, sourceKey) {
    return (await prisma.policySource.findUnique({
      where: { organizationId_sourceKey: { organizationId, sourceKey } },
    })) as unknown as PolicySourceRecord | null;
  },
  async findSourceUnitById(id) {
    return prisma.sourceUnit.findUnique({ where: { id } });
  },
  async findSourceUnitByKey(policySourceId, unitKey) {
    return prisma.sourceUnit.findUnique({
      where: { policySourceId_unitKey: { policySourceId, unitKey } },
    });
  },
  async listSourceUnitsByKeys(unitKeys) {
    return prisma.sourceUnit.findMany({ where: { unitKey: { in: unitKeys } } });
  },
  async listOutgoingDependencies(fromUnitId) {
    return prisma.sourceDependency.findMany({ where: { fromUnitId } });
  },
};

// Org-scoped read adapter for Source Retrieval v1. Kept here so the
// citationRetrieval module never imports Prisma directly.
import type { CitationReadRepository } from "./citationRetrieval";

export const prismaCitationReadRepository: CitationReadRepository = {
  async listSourceUnitsByKeysInOrg(organizationId, unitKeys) {
    if (unitKeys.length === 0) return [];
    return prisma.sourceUnit.findMany({
      where: {
        unitKey: { in: unitKeys },
        policySource: { organizationId },
      },
    });
  },
  async findSourceUnitByIdInOrg(id, organizationId) {
    return prisma.sourceUnit.findFirst({
      where: { id, policySource: { organizationId } },
    });
  },
  async listOutgoingDependencies(fromUnitId) {
    return prismaSourcesRepository.listOutgoingDependencies(fromUnitId);
  },
  async findPolicySourceById(id) {
    return prismaSourcesRepository.findPolicySourceById(id);
  },
};

// Live, org-scoped summary of what has been ingested for semantic retrieval:
// each PolicySource with its unit counts (total / approved / embedded).
// Used by the /sources registry page (which must not touch Prisma directly).
export interface IngestedCorpusDoc {
  id: string;
  sourceKey: string;
  name: string;
  version: string | null;
  jurisdiction: string | null;
  publisher: string | null;
  total: number;
  approved: number;
  embedded: number;
}

export async function listIngestedCorpus(
  organizationId: string,
): Promise<IngestedCorpusDoc[]> {
  const docs = await prisma.policySource.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      sourceKey: true,
      name: true,
      version: true,
      jurisdiction: true,
      publisher: true,
    },
  });
  const rows = await Promise.all(
    docs.map(async (d) => {
      const [total, approved, embedded] = await Promise.all([
        prisma.sourceUnit.count({ where: { policySourceId: d.id } }),
        prisma.sourceUnit.count({
          where: { policySourceId: d.id, approvalStatus: "APPROVED" },
        }),
        prisma.sourceUnit.count({
          where: { policySourceId: d.id, embeddedAt: { not: null } },
        }),
      ]);
      return { ...d, total, approved, embedded };
    }),
  );
  // Retrievable (embedded) documents first, then by name.
  return rows.sort(
    (a, b) => b.embedded - a.embedded || a.name.localeCompare(b.name),
  );
}

export interface CoverageDoc {
  id: string;
  name: string;
  units: { unitLabel: string; title: string }[];
}

// Per-document list of retrievable source units (approved + embedded), read
// live so the coverage view reflects the real corpus instead of a hardcoded
// subset. Documents with the most units first.
export async function listCoverageByDocument(
  organizationId: string,
): Promise<CoverageDoc[]> {
  const docs = await prisma.policySource.findMany({
    where: { organizationId },
    select: { id: true, name: true },
  });
  const out = await Promise.all(
    docs.map(async (d) => {
      const units = await prisma.sourceUnit.findMany({
        where: {
          policySourceId: d.id,
          approvalStatus: "APPROVED",
          embeddedAt: { not: null },
        },
        orderBy: { unitKey: "asc" },
        select: { unitLabel: true, title: true },
      });
      return { id: d.id, name: d.name, units };
    }),
  );
  return out
    .filter((d) => d.units.length > 0)
    .sort(
      (a, b) => b.units.length - a.units.length || a.name.localeCompare(b.name),
    );
}
