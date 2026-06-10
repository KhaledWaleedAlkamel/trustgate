import { describe, it, expect } from "vitest";
import { assertOrgAccess, canAccessOrg, NotFoundError } from "@/lib/security/orgAccess";

describe("organization access helper", () => {
  it("allows access when org ids match", () => {
    expect(canAccessOrg({ organizationId: "org_A" }, "org_A")).toBe(true);
  });

  it("denies cross-org access", () => {
    expect(canAccessOrg({ organizationId: "org_A" }, "org_B")).toBe(false);
  });

  it("assertOrgAccess throws NotFoundError (not Forbidden) to avoid leaking existence", () => {
    expect(() => assertOrgAccess({ organizationId: "org_A" }, "org_B")).toThrow(
      NotFoundError,
    );
    expect(() => assertOrgAccess({ organizationId: "org_A" }, "org_A")).not.toThrow();
  });
});
