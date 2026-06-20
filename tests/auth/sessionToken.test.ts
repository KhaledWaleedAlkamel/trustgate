import { describe, it, expect } from "vitest";
import {
  createSessionToken,
  readSessionToken,
  SESSION_TTL_SECONDS,
} from "@/lib/auth/sessionToken";

const SECRET = "test-secret-at-least-32-characters-long-xxxxx";
const NOW = 1_700_000_000; // fixed clock for deterministic expiry tests

describe("session token (signed-cookie session)", () => {
  it("round-trips the userId for a valid, unexpired token", () => {
    const token = createSessionToken("user-123", SECRET, { nowSeconds: NOW });
    expect(readSessionToken(token, SECRET, { nowSeconds: NOW })).toEqual({
      userId: "user-123",
    });
  });

  it("rejects a token signed with a different secret (forgery)", () => {
    const token = createSessionToken("user-123", SECRET, { nowSeconds: NOW });
    expect(readSessionToken(token, "some-other-secret", { nowSeconds: NOW })).toBeNull();
  });

  it("rejects a token whose payload was tampered with", () => {
    const token = createSessionToken("user-123", SECRET, { nowSeconds: NOW });
    const [, sig] = token.split(".");
    // swap in a different (attacker-chosen) payload, keep the old signature
    const forgedBody = Buffer.from(JSON.stringify({ userId: "admin", exp: NOW + 999 })).toString("base64url");
    expect(readSessionToken(`${forgedBody}.${sig}`, SECRET, { nowSeconds: NOW })).toBeNull();
  });

  it("rejects an expired token", () => {
    const token = createSessionToken("user-123", SECRET, {
      nowSeconds: NOW,
      ttlSeconds: 60,
    });
    expect(readSessionToken(token, SECRET, { nowSeconds: NOW + 61 })).toBeNull();
  });

  it("accepts a token that is still within its lifetime", () => {
    const token = createSessionToken("user-123", SECRET, { nowSeconds: NOW });
    expect(
      readSessionToken(token, SECRET, { nowSeconds: NOW + SESSION_TTL_SECONDS - 1 }),
    ).toEqual({ userId: "user-123" });
  });

  it("rejects malformed garbage instead of throwing", () => {
    for (const junk of ["", "nope", "a.b.c", "....", "onlyonepart"]) {
      expect(readSessionToken(junk, SECRET, { nowSeconds: NOW })).toBeNull();
    }
  });
});
