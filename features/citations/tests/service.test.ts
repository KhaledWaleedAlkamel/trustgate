import { describe, it, expect, beforeEach } from "vitest";
import { makeCitationsService } from "../service";
import type {
  CitationRecord,
  CitationsRepository,
  CreateCitationInput,
} from "../repository";
import type {
  PolicySourceRecord,
  SourcesRepository,
  SourceUnitRecord,
} from "@/features/sources/repository";

class FakeCitationsRepository implements CitationsRepository {
  records: CitationRecord[] = [];
  private n = 0;
  async createForFinding(input: CreateCitationInput) {
    this.n += 1;
    const r: CitationRecord = {
      id: `c_${this.n}`,
      findingId: input.findingId,
      sourceUnitId: input.sourceUnitId,
      quote: input.quote ?? null,
      relevanceNote: input.relevanceNote ?? null,
      createdAt: new Date(),
    };
    this.records.push(r);
    return r;
  }
  async listByFinding(findingId: string) {
    return this.records.filter((r) => r.findingId === findingId);
  }
}

// Minimal sources fake that exposes only what citationsService uses.
class StubSourcesRepository implements Pick<SourcesRepository, "findSourceUnitById" | "findPolicySourceById"> {
  units: SourceUnitRecord[] = [];
  policySources: PolicySourceRecord[] = [];
  async findSourceUnitById(id: string) {
    return this.units.find((u) => u.id === id) ?? null;
  }
  async findPolicySourceById(id: string) {
    return this.policySources.find((p) => p.id === id) ?? null;
  }
}

function seedUnit(stub: StubSourcesRepository): SourceUnitRecord {
  const ps: PolicySourceRecord = {
    id: "ps_1",
    organizationId: "org_A",
    sourceKey: "ecl",
    name: "Saudi E-Commerce Law",
    jurisdiction: "SA",
    publisher: null,
    version: "2019",
    effectiveDate: null,
    sourceUrl: null,
    profile: {
      sourceType: "LAW",
      structureType: "ARTICLE_BASED",
      defaultUnitType: "ARTICLE",
      hasChapters: false,
      hasDefinitions: true,
      hasExamples: false,
      dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
      citationStyle: "ARTICLE_AND_PAGE",
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  stub.policySources.push(ps);
  const unit: SourceUnitRecord = {
    id: "u_1",
    policySourceId: ps.id,
    unitKey: "ECL_ARTICLE_10",
    unitLabel: "Article 10",
    title: "Advertising compliance",
    text: "...",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    pageStart: 4,
    pageEnd: 5,
    topicTags: ["advertising"],
    isGlobalContext: false,
    approvalStatus: "APPROVED",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  stub.units.push(unit);
  return unit;
}

describe("citationsService", () => {
  let citations: FakeCitationsRepository;
  let sources: StubSourcesRepository;
  let svc: ReturnType<typeof makeCitationsService>;
  beforeEach(() => {
    citations = new FakeCitationsRepository();
    sources = new StubSourcesRepository();
    svc = makeCitationsService({
      citations,
      sources: sources as unknown as SourcesRepository,
    });
  });

  it("links a RiskFinding to a SourceUnit", async () => {
    const unit = seedUnit(sources);
    const created = await svc.attach({
      findingId: "find_1",
      sourceUnitId: unit.id,
      quote: "Exact quote",
      relevanceNote: "Why this passage applies",
    });
    expect(created.findingId).toBe("find_1");
    expect(created.sourceUnitId).toBe(unit.id);
  });

  it("listForFinding output includes document name, unit label, title, and page range", async () => {
    const unit = seedUnit(sources);
    await svc.attach({
      findingId: "find_1",
      sourceUnitId: unit.id,
      quote: "Q",
      relevanceNote: "R",
    });
    const out = await svc.listForFinding("find_1");
    expect(out).toHaveLength(1);
    const c = out[0];
    expect(c.unit.unitLabel).toBe("Article 10");
    expect(c.unit.title).toBe("Advertising compliance");
    expect(c.unit.pageStart).toBe(4);
    expect(c.unit.pageEnd).toBe(5);
    expect(c.policySource.name).toBe("Saudi E-Commerce Law");
  });
});
