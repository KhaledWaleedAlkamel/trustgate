import { describe, it, expect } from "vitest";
import { makeAuthService } from "@/features/auth/service";
import { hashPassword } from "@/lib/auth/password";
import type { AuthRepository, AuthUserRecord } from "@/features/auth/repository";

function fakeRepo(users: AuthUserRecord[]): AuthRepository {
  return {
    async findByEmail(email) {
      return users.find((u) => u.email === email) ?? null;
    },
    async findById(id) {
      return users.find((u) => u.id === id) ?? null;
    },
  };
}

const base: Omit<AuthUserRecord, "hashedPassword"> = {
  id: "u1",
  email: "trustgate@pdry.me",
  organizationId: "org-1",
  role: "ADMIN",
};

describe("authService.verifyCredentials", () => {
  it("returns the session user for a correct email + password", async () => {
    const hashedPassword = await hashPassword("correct-horse-battery");
    const svc = makeAuthService(fakeRepo([{ ...base, hashedPassword }]));
    // mixed-case + padded email must still match the stored lowercase email
    const user = await svc.verifyCredentials("  TrustGate@PDRY.me ", "correct-horse-battery");
    expect(user).toEqual({
      id: "u1",
      email: "trustgate@pdry.me",
      organizationId: "org-1",
      role: "ADMIN",
    });
  });

  it("returns null for a wrong password", async () => {
    const hashedPassword = await hashPassword("correct-horse-battery");
    const svc = makeAuthService(fakeRepo([{ ...base, hashedPassword }]));
    expect(await svc.verifyCredentials("trustgate@pdry.me", "wrong-password")).toBeNull();
  });

  it("returns null for an unknown email (no user enumeration)", async () => {
    const svc = makeAuthService(fakeRepo([]));
    expect(await svc.verifyCredentials("nobody@pdry.me", "any-long-password")).toBeNull();
  });

  it("returns null when the user row has no password set (legacy/demo rows)", async () => {
    const svc = makeAuthService(fakeRepo([{ ...base, hashedPassword: null }]));
    expect(await svc.verifyCredentials("trustgate@pdry.me", "any-long-password")).toBeNull();
  });

  it("getUserById maps a row to a SessionUser, or null if missing", async () => {
    const hashedPassword = await hashPassword("correct-horse-battery");
    const svc = makeAuthService(fakeRepo([{ ...base, hashedPassword }]));
    expect(await svc.getUserById("u1")).toEqual({
      id: "u1",
      email: "trustgate@pdry.me",
      organizationId: "org-1",
      role: "ADMIN",
    });
    expect(await svc.getUserById("does-not-exist")).toBeNull();
  });
});
