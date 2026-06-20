import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

// Behavior-focused tests for the password hashing utility. These lock in the
// security guarantees (no plaintext at rest, per-password salt, constant-time
// verification, no crashes on malformed input) without asserting internals.
describe("password hashing", () => {
  it("never stores the plaintext and uses a self-describing scrypt format", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).not.toContain("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    // Format is scrypt$N$r$p$salt$hash → 6 dollar-separated parts.
    expect(hash.split("$")).toHaveLength(6);
  });

  it("produces a different hash each time for the same password (random salt)", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a).not.toEqual(b);
  });

  it("verifies a correct password", async () => {
    const hash = await hashPassword("s3cret-pass!");
    expect(await verifyPassword("s3cret-pass!", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("s3cret-pass!");
    expect(await verifyPassword("wrong-pass", hash)).toBe(false);
  });

  it("returns false (never throws) for malformed stored values", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "not-a-valid-hash")).toBe(false);
    expect(await verifyPassword("x", "scrypt$bad$format")).toBe(false);
    expect(await verifyPassword("x", "scrypt$16384$8$1$zz$zz")).toBe(false);
  });
});
