// Citation auto-attach — drives attachCitationsForFinding through a stub
// CitationRetrievalService. Verifies:
//   - only primarySourceUnits are persisted
//   - requiredContextUnits and relatedUnits are NOT persisted
//   - non-APPROVED units are filtered out defensively
//   - cross-organization units are never attached
//   - empty retrieval → no rows, no error

import { describe, it, expect, beforeEach } from "vitest";
import { attachCitationsForFinding } from "../attachmentService";
import { FakeCitationsRepository } from "@/tests/helpers/fakes";
import type {
  CitationBundle,
  CitationRetrievalService,
  RetrievedUnit,
} from "@/features/sources/citationRetrieval";
import type {
  PolicySourceRecord,
  SourceUnitRecord,
} from "@/features/sources/repository";

const ORG = "org_A";
const OTHER_ORG = "org_B";

function unit(
  partial: Partial<SourceUnitRecord> & { id: string; unitKey: string },
): SourceUnitRecord {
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

function ps(id: string, organizationId: string = ORG): PolicySourceRecord {
  return {
    id,
    organizationId,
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

function bundle(parts: {
  primary?: RetrievedUnit[];
  context?: RetrievedUnit[];
  related?: RetrievedUnit[];
}): CitationBundle {
  return {
    primarySourceUnits: parts.primary ?? [],
    requiredContextUnits: parts.context ?? [],
    relatedUnits: parts.related ?? [],
    debug: {
      seedKeysFromCategory: [],
      rankingScores: [],
      expansionPath: [],
    },
  };
}

function stubRetrieval(b: CitationBundle): CitationRetrievalService {
  return {
    async retrieveCitationsForFinding() {
      return b;
    },
  };
}

function input(overrides: Partial<{
  id: string;
  category: string;
  organizationId: string;
  reviewMode: string;
}> = {}) {
  return {
    id: overrides.id ?? "find_1",
    category: overrides.category ?? "MISLEADING_CLAIM",
    organizationId: overrides.organizationId ?? ORG,
    reviewMode: overrides.reviewMode ?? "PUBLIC_CLAIMS_REVIEW",
  };
}

describe("attachCitationsForFinding — persists only primary units", () => {
  let citations: FakeCitationsRepository;
  beforeEach(() => {
    citations = new FakeCitationsRepository();
  });

  it("attaches every APPROVED primary unit returned by retrieval", async () => {
    const primary = [
      { unit: unit({ id: "u1", unitKey: "K1" }), policySource: ps("ps_1") },
      { unit: unit({ id: "u2", unitKey: "K2" }), policySource: ps("ps_1") },
    ];
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({ primary })) },
      input(),
    );
    expect(n).toBe(2);
    expect(citations.records.map((c) => c.sourceUnitId)).toEqual(["u1", "u2"]);
  });

  it("does NOT persist requiredContextUnits as flat FindingSourceCitation rows", async () => {
    const primary = [
      { unit: unit({ id: "u1", unitKey: "K1" }), policySource: ps("ps_1") },
    ];
    const context = [
      { unit: unit({ id: "u_ctx", unitKey: "K_CTX" }), policySource: ps("ps_1") },
    ];
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({ primary, context })) },
      input(),
    );
    expect(n).toBe(1);
    expect(citations.records.map((c) => c.sourceUnitId)).toEqual(["u1"]);
    expect(citations.records.find((c) => c.sourceUnitId === "u_ctx")).toBeUndefined();
  });

  it("does NOT persist relatedUnits as flat FindingSourceCitation rows", async () => {
    const primary = [
      { unit: unit({ id: "u1", unitKey: "K1" }), policySource: ps("ps_1") },
    ];
    const related = [
      { unit: unit({ id: "u_rel", unitKey: "K_REL" }), policySource: ps("ps_1") },
    ];
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({ primary, related })) },
      input(),
    );
    expect(n).toBe(1);
    expect(citations.records.find((c) => c.sourceUnitId === "u_rel")).toBeUndefined();
  });

  it("defensively filters DEPRECATED, DISABLED, and DRAFT primary units", async () => {
    const primary = [
      {
        unit: unit({ id: "u_dep", unitKey: "KD", approvalStatus: "DEPRECATED" }),
        policySource: ps("ps_1"),
      },
      {
        unit: unit({ id: "u_dis", unitKey: "KS", approvalStatus: "DISABLED" }),
        policySource: ps("ps_1"),
      },
      {
        unit: unit({ id: "u_draft", unitKey: "KX", approvalStatus: "DRAFT" }),
        policySource: ps("ps_1"),
      },
      {
        unit: unit({ id: "u_ok", unitKey: "KOK", approvalStatus: "APPROVED" }),
        policySource: ps("ps_1"),
      },
    ];
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({ primary })) },
      input(),
    );
    expect(n).toBe(1);
    expect(citations.records[0].sourceUnitId).toBe("u_ok");
  });

  it("never persists a unit whose PolicySource belongs to a foreign organization", async () => {
    const primary = [
      {
        unit: unit({ id: "u_foreign", unitKey: "KF" }),
        policySource: ps("ps_other", OTHER_ORG),
      },
      {
        unit: unit({ id: "u_ours", unitKey: "KO" }),
        policySource: ps("ps_ours", ORG),
      },
    ];
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({ primary })) },
      input({ organizationId: ORG }),
    );
    expect(n).toBe(1);
    expect(citations.records[0].sourceUnitId).toBe("u_ours");
  });

  it("writes no citation rows when retrieval returns no primary units", async () => {
    const n = await attachCitationsForFinding(
      { citations, retrieval: stubRetrieval(bundle({})) },
      input(),
    );
    expect(n).toBe(0);
    expect(citations.records).toEqual([]);
  });
});
