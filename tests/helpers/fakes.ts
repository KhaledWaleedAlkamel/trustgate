// Shared in-memory fake repositories for tests.
// Production code never imports from tests/.

import type {
  CreateClaimInput,
  ClaimRecord,
  ClaimsRepository,
} from "@/features/claims/repository";
import type {
  CreateFindingInput,
  FindingsRepository,
  RiskFindingRecord,
} from "@/features/findings/repository";
import type {
  CitationRecord,
  CitationsRepository,
  CreateCitationInput,
} from "@/features/citations/repository";
import type {
  CreatePolicySourceInput,
  CreateSourceDependencyInput,
  CreateSourceUnitInput,
  PolicySourceRecord,
  SourceDependencyRecord,
  SourcesRepository,
  SourceUnitRecord,
} from "@/features/sources/repository";
import type { CitationReadRepository } from "@/features/sources/citationRetrieval";
import type {
  ReviewRequestRecord,
  ReviewsRepository,
} from "@/features/reviews/repository";
import type {
  CreatePromptRunInput,
  PromptRunRecord,
  PromptRunsRepository,
} from "@/features/prompt-runs/repository";
import type {
  CreateRecommendationInput,
  RecommendationRecord,
  RecommendationsRepository,
} from "@/features/recommendations/repository";

let counter = 0;
const id = (p: string) => `${p}_${++counter}`;

export class FakeReviewsRepository implements ReviewsRepository {
  records: ReviewRequestRecord[] = [];
  async create(input: Parameters<ReviewsRepository["create"]>[0]) {
    const r: ReviewRequestRecord = {
      id: id("rev"),
      organizationId: input.organizationId,
      createdById: input.createdById,
      title: input.title,
      mode: input.mode,
      audience: input.audience ?? null,
      riskTolerance: input.riskTolerance ?? null,
      inputText: input.inputText,
      status: input.status,
      finalDecision: null,
      riskLevel: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByOrg({ organizationId }: { organizationId: string }) {
    return this.records.filter((r) => r.organizationId === organizationId);
  }
  async listByStatusInOrg(
    organizationId: string,
    status: ReviewRequestRecord["status"],
  ) {
    return this.records.filter(
      (r) => r.organizationId === organizationId && r.status === status,
    );
  }
  async findByIdInOrg(rid: string, organizationId: string) {
    return this.records.find((r) => r.id === rid && r.organizationId === organizationId) ?? null;
  }
  async updateAnalysisOutcome(
    rid: string,
    patch: { status: ReviewRequestRecord["status"]; riskLevel: ReviewRequestRecord["riskLevel"] },
  ) {
    const r = this.records.find((x) => x.id === rid);
    if (!r) throw new Error("not found");
    r.status = patch.status;
    r.riskLevel = patch.riskLevel;
    return r;
  }
  async updateDecision(
    rid: string,
    patch: {
      finalDecision: NonNullable<ReviewRequestRecord["finalDecision"]>;
      status: ReviewRequestRecord["status"];
    },
  ) {
    const r = this.records.find((x) => x.id === rid);
    if (!r) throw new Error("not found");
    r.finalDecision = patch.finalDecision;
    r.status = patch.status;
    return r;
  }
  async getDashboardCountsInOrg(organizationId: string) {
    const inOrg = this.records.filter((r) => r.organizationId === organizationId);
    return {
      total: inOrg.length,
      readyForReview: inOrg.filter((r) => r.status === "READY_FOR_REVIEW").length,
      decided: inOrg.filter((r) => r.status === "DECIDED").length,
      highRisk: inOrg.filter(
        (r) => r.riskLevel === "RED" || r.riskLevel === "BLACK",
      ).length,
    };
  }
}

export class FakeClaimsRepository implements ClaimsRepository {
  records: ClaimRecord[] = [];
  async createForReview(input: CreateClaimInput) {
    const r: ClaimRecord = {
      id: id("claim"),
      reviewRequestId: input.reviewRequestId,
      text: input.text,
      claimType: input.claimType,
      sourceStatus: input.sourceStatus,
      confidence: input.confidence ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(rid: string) {
    return this.records.filter((r) => r.reviewRequestId === rid);
  }
}

export class FakeFindingsRepository implements FindingsRepository {
  records: RiskFindingRecord[] = [];
  async createForReview(input: CreateFindingInput) {
    const r: RiskFindingRecord = {
      id: id("find"),
      reviewRequestId: input.reviewRequestId,
      claimId: input.claimId ?? null,
      category: input.category,
      severity: input.severity,
      title: input.title,
      explanation: input.explanation,
      evidence: input.evidence ?? null,
      escalationRequired: input.escalationRequired,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(rid: string) {
    return this.records.filter((r) => r.reviewRequestId === rid);
  }
}

export class FakeCitationsRepository implements CitationsRepository {
  records: CitationRecord[] = [];
  async createForFinding(input: CreateCitationInput) {
    const r: CitationRecord = {
      id: id("c"),
      findingId: input.findingId,
      sourceUnitId: input.sourceUnitId,
      quote: input.quote ?? null,
      relevanceNote: input.relevanceNote ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByFinding(fid: string) {
    return this.records.filter((r) => r.findingId === fid);
  }
}

export class FakePromptRunsRepository implements PromptRunsRepository {
  records: PromptRunRecord[] = [];
  async create(input: CreatePromptRunInput) {
    const r: PromptRunRecord = {
      id: id("pr"),
      reviewRequestId: input.reviewRequestId,
      model: input.model,
      promptVersion: input.promptVersion,
      inputHash: input.inputHash,
      resultHash: input.resultHash,
      tokenInput: input.tokenInput,
      tokenOutput: input.tokenOutput,
      executiveSummary: input.executiveSummary ?? null,
      boundaryNotice: input.boundaryNotice ?? null,
      questionsForReviewer: input.questionsForReviewer ?? [],
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByReview(rid: string) {
    return this.records.filter((r) => r.reviewRequestId === rid);
  }
}

export class FakeRecommendationsRepository implements RecommendationsRepository {
  records: RecommendationRecord[] = [];
  async createForFinding(input: CreateRecommendationInput) {
    const r: RecommendationRecord = {
      id: id("rec"),
      findingId: input.findingId,
      action: input.action,
      saferWording: input.saferWording ?? null,
      ownerRole: input.ownerRole,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByFinding(fid: string) {
    return this.records.filter((r) => r.findingId === fid);
  }
}

export class FakeSourcesRepository implements SourcesRepository {
  policySources: PolicySourceRecord[] = [];
  units: SourceUnitRecord[] = [];
  dependencies: SourceDependencyRecord[] = [];

  async createPolicySource(input: CreatePolicySourceInput) {
    const r: PolicySourceRecord = {
      id: id("ps"),
      organizationId: input.organizationId,
      sourceKey: input.sourceKey,
      name: input.name,
      jurisdiction: input.jurisdiction ?? null,
      publisher: input.publisher ?? null,
      version: input.version ?? null,
      effectiveDate: input.effectiveDate ?? null,
      sourceUrl: input.sourceUrl ?? null,
      profile: input.profile ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.policySources.push(r);
    return r;
  }
  async createSourceUnit(input: CreateSourceUnitInput) {
    const r: SourceUnitRecord = {
      id: id("u"),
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
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.units.push(r);
    return r;
  }
  async createSourceDependency(input: CreateSourceDependencyInput) {
    const r: SourceDependencyRecord = {
      id: id("d"),
      fromUnitId: input.fromUnitId,
      toUnitId: input.toUnitId,
      relationType: input.relationType,
      note: input.note ?? null,
      createdAt: new Date(),
    };
    this.dependencies.push(r);
    return r;
  }
  async findPolicySourceById(pid: string) {
    return this.policySources.find((p) => p.id === pid) ?? null;
  }
  async findPolicySourceByKeyInOrg(organizationId: string, sourceKey: string) {
    return (
      this.policySources.find(
        (p) => p.organizationId === organizationId && p.sourceKey === sourceKey,
      ) ?? null
    );
  }
  async findSourceUnitById(uid: string) {
    return this.units.find((u) => u.id === uid) ?? null;
  }
  async findSourceUnitByKey(policySourceId: string, unitKey: string) {
    return (
      this.units.find((u) => u.policySourceId === policySourceId && u.unitKey === unitKey) ?? null
    );
  }
  async listSourceUnitsByKeys(unitKeys: string[]) {
    return this.units.filter((u) => unitKeys.includes(u.unitKey));
  }
  async listOutgoingDependencies(fromUnitId: string) {
    return this.dependencies.filter((d) => d.fromUnitId === fromUnitId);
  }
}

// Org-scoped read adapter used by the Source Retrieval v1 service in tests.
export function makeFakeCitationReadRepo(
  src: FakeSourcesRepository,
): CitationReadRepository {
  return {
    async listSourceUnitsByKeysInOrg(organizationId, unitKeys) {
      if (unitKeys.length === 0) return [];
      const psIds = new Set(
        src.policySources
          .filter((p) => p.organizationId === organizationId)
          .map((p) => p.id),
      );
      return src.units.filter(
        (u) => psIds.has(u.policySourceId) && unitKeys.includes(u.unitKey),
      );
    },
    async findSourceUnitByIdInOrg(unitId, organizationId) {
      const psIds = new Set(
        src.policySources
          .filter((p) => p.organizationId === organizationId)
          .map((p) => p.id),
      );
      return (
        src.units.find(
          (u) => u.id === unitId && psIds.has(u.policySourceId),
        ) ?? null
      );
    },
    async listOutgoingDependencies(fromUnitId) {
      return src.dependencies.filter((d) => d.fromUnitId === fromUnitId);
    },
    async findPolicySourceById(id) {
      return src.policySources.find((p) => p.id === id) ?? null;
    },
  };
}
