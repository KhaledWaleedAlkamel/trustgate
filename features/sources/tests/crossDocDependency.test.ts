import { describe, it, expect } from "vitest";
import { makeSourcesService } from "../service";
import { FakeSourcesRepository } from "@/tests/helpers/fakes";

describe("SourceDependency — cross-document support", () => {
  it("a dependency may link units that belong to different PolicySources", async () => {
    const repo = new FakeSourcesRepository();
    const psA = await repo.createPolicySource({
      organizationId: "org_A",
      sourceKey: "doc-a",
      name: "Doc A",
    });
    const psB = await repo.createPolicySource({
      organizationId: "org_A",
      sourceKey: "doc-b",
      name: "Doc B",
    });
    const u1 = await repo.createSourceUnit({
      policySourceId: psA.id,
      unitKey: "DOCA_U1",
      unitLabel: "A.U1",
      title: "Article 1 of Doc A",
      text: "...",
      unitType: "ARTICLE",
      legalWeight: "BINDING",
      approvalStatus: "APPROVED",
    });
    const u2 = await repo.createSourceUnit({
      policySourceId: psB.id,
      unitKey: "DOCB_DEF",
      unitLabel: "B.DEF",
      title: "Global definitions in Doc B",
      text: "...",
      unitType: "DEFINITIONS",
      legalWeight: "CONTEXT_ONLY",
      isGlobalContext: true,
      approvalStatus: "APPROVED",
    });
    // Doc A unit depends on a Doc B unit (cross-document context).
    await repo.createSourceDependency({
      fromUnitId: u1.id,
      toUnitId: u2.id,
      relationType: "DEFINES",
    });

    const svc = makeSourcesService({ sources: repo });
    const out = await svc.retrieveForUnitKeys(["DOCA_U1"]);
    const keys = out.map((r) => r.unit.unitKey);
    expect(keys).toContain("DOCA_U1");
    expect(keys).toContain("DOCB_DEF"); // cross-document expansion succeeded
    const policies = new Set(out.map((r) => r.policySource.id));
    expect(policies.size).toBe(2);
  });
});
