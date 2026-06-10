import { describe, it, expect } from "vitest";
import { assertRole, hasAtLeastRole, hasRole } from "@/lib/security/roles";

describe("role helper", () => {
  it("hasRole matches allowed list", () => {
    expect(hasRole({ role: "REVIEWER" }, ["REVIEWER", "ADMIN"])).toBe(true);
    expect(hasRole({ role: "VIEWER" }, ["REVIEWER", "ADMIN"])).toBe(false);
  });

  it("hasAtLeastRole respects the hierarchy", () => {
    expect(hasAtLeastRole({ role: "ADMIN" }, "REVIEWER")).toBe(true);
    expect(hasAtLeastRole({ role: "REVIEWER" }, "REVIEWER")).toBe(true);
    expect(hasAtLeastRole({ role: "CONTRIBUTOR" }, "REVIEWER")).toBe(false);
    expect(hasAtLeastRole({ role: "VIEWER" }, "CONTRIBUTOR")).toBe(false);
  });

  it("assertRole throws FORBIDDEN_ROLE when role is not allowed", () => {
    expect(() => assertRole({ role: "VIEWER" }, ["ADMIN"])).toThrow("FORBIDDEN_ROLE");
    expect(() => assertRole({ role: "ADMIN" }, ["ADMIN"])).not.toThrow();
  });
});
