import { describe, it, expect } from "vitest";
import {
  normalizeEmail,
  validatePasswordStrength,
  MIN_PASSWORD_LENGTH,
} from "@/lib/auth/provisioning";

describe("normalizeEmail", () => {
  it("lowercases and trims so case/whitespace can't create duplicate accounts", () => {
    expect(normalizeEmail("  TrustGate@PDRY.me ")).toBe("trustgate@pdry.me");
  });
});

describe("validatePasswordStrength", () => {
  it("accepts a sufficiently long password (returns null = no error)", () => {
    expect(validatePasswordStrength("a-decent-passphrase")).toBeNull();
  });

  it("rejects an empty password", () => {
    expect(validatePasswordStrength("")).toBeTruthy();
  });

  it(`rejects passwords shorter than ${MIN_PASSWORD_LENGTH} characters`, () => {
    const err = validatePasswordStrength("short");
    expect(err).toBeTruthy();
    expect(err).toContain(String(MIN_PASSWORD_LENGTH));
  });

  it("rejects absurdly long input (scrypt DoS guard)", () => {
    expect(validatePasswordStrength("x".repeat(500))).toBeTruthy();
  });
});
