import { describe, it, expect, beforeEach } from "vitest";
import { attachCitationsForFinding } from "../attachmentService";
import { FakeCitationsRepository } from "@/tests/helpers/fakes";
import type { RetrievedUnit } from "@/features/sources/service";
import type { PolicySourceRecord, SourceUnitRecord } from "@/features/sources/repository";

function unit(partial: Partial<SourceUnitRecord> & { id: string; unitKey: string }): SourceUnitRecord {
  return {
    policySourceId: "ps_1",
    unitLabel: partial.unitKey,
    title: "x",
    text: "x",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    pageStart: null,
    pageEnd: null,
    topicTags: [],
    isGlobalContext: false,
    approvalStatus: "APPROVED",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...partial,
  };
}

function ps(id: string): PolicySourceRecord {
  return {
    id,
    organizationId: "org_A",
    sourceKey: id,
    name: id,
    jurisdiction: null,
    publisher: null,
    version: null,
    effectiveDate: null,
    sourceUrl: null,
    profile: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function stubSources(retrieved: RetrievedUnit[]) {
  return {
    async retrieveForCategory() {
      return retrieved;
    },
  };
}

describe("attachCitationsForFinding", () => {
  let citations: FakeCitationsRepository;
  beforeEach(() => {
    citations = new FakeCitationsRepository();
  });

  it("attaches all APPROVED units returned by the retriever", async () => {
    const u1 = unit({ id: "u1", unitKey: "K1" });
    const u2 = unit({ id: "u2", unitKey: "K2" });
    const n = await attachCitationsForFinding(
      { citations, sources: stubSources([{ unit: u1, policySource: ps("ps_1") }, { unit: u2, policySource: ps("ps_1") }]) },
      { id: "find_1", category: "MISLEADING_CLAIM" },
    );
    expect(n).toBe(2);
    expect(citations.records).toHaveLength(2);
  });

  it("defensively filters DEPRECATED and DISABLED units", async () => {
    const u1 = unit({ id: "u1", unitKey: "K1", approvalStatus: "DEPRECATED" });
    const u2 = unit({ id: "u2", unitKey: "K2", approvalStatus: "DISABLED" });
    const u3 = unit({ id: "u3", unitKey: "K3" });
    const n = await attachCitationsForFinding(
      { citations, sources: stubSources([
        { unit: u1, policySource: ps("ps_1") },
        { unit: u2, policySource: ps("ps_1") },
        { unit: u3, policySource: ps("ps_1") },
      ]) },
      { id: "find_1", category: "MISLEADING_CLAIM" },
    );
    expect(n).toBe(1);
    expect(citations.records[0].sourceUnitId).toBe("u3");
  });

  it("attaches zero when retrieval has no matches", async () => {
    const n = await attachCitationsForFinding(
      { citations, sources: stubSources([]) },
      { id: "find_x", category: "REPUTATION_CULTURAL" },
    );
    expect(n).toBe(0);
    expect(citations.records).toEqual([]);
  });

  it("accepts retrieved units across multiple PolicySources (cross-document citation)", async () => {
    const u1 = unit({ id: "u_a1", unitKey: "DOCA_U1", policySourceId: "ps_A" });
    const u2 = unit({ id: "u_b1", unitKey: "DOCB_U1", policySourceId: "ps_B" });
    const n = await attachCitationsForFinding(
      { citations, sources: stubSources([
        { unit: u1, policySource: ps("ps_A") },
        { unit: u2, policySource: ps("ps_B") },
      ]) },
      { id: "find_1", category: "MISLEADING_CLAIM" },
    );
    expect(n).toBe(2);
    const uniquePolicies = new Set(citations.records.map((c) => c.sourceUnitId));
    expect(uniquePolicies.size).toBe(2);
  });
});
