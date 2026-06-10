// Production safety gate for the demo session.
// Confirms that:
//   1. Development/test mode still returns the hardcoded demo user (so the
//      existing pipeline tests and a local demo workflow keep working).
//   2. Production mode refuses to return the demo user — under no condition
//      may a production request silently receive ADMIN.
//   3. Operators can explicitly turn the demo session off in dev via
//      DEMO_AUTH_ENABLED=false (handy for testing logged-out flows locally).
//   4. The production error is clear about what is missing — not a generic
//      UNAUTHENTICATED throw.

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getCurrentUser, requireUser } from "@/lib/auth/session";

describe("getCurrentUser — production safety gate", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the demo user in development mode by default", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DEMO_AUTH_ENABLED", "");
    const user = await getCurrentUser();
    expect(user).not.toBeNull();
    expect(user!.role).toBe("ADMIN");
    expect(user!.organizationId).toBe("dev-org-1");
  });

  it("returns the demo user in test mode by default (existing test suite stays green)", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DEMO_AUTH_ENABLED", "");
    const user = await getCurrentUser();
    expect(user).not.toBeNull();
    expect(user!.role).toBe("ADMIN");
  });

  it("returns null in development when DEMO_AUTH_ENABLED is explicitly 'false'", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DEMO_AUTH_ENABLED", "false");
    const user = await getCurrentUser();
    expect(user).toBeNull();
  });

  it("throws PRODUCTION_AUTH_NOT_CONFIGURED in production (never returns the demo user)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_AUTH_ENABLED", "");
    await expect(getCurrentUser()).rejects.toThrow(
      /PRODUCTION_AUTH_NOT_CONFIGURED/,
    );
  });

  it("still throws in production even if DEMO_AUTH_ENABLED=true is set (cannot be flipped on)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_AUTH_ENABLED", "true");
    await expect(getCurrentUser()).rejects.toThrow(
      /PRODUCTION_AUTH_NOT_CONFIGURED/,
    );
  });

  it("production error explains that real auth is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    let message = "";
    try {
      await getCurrentUser();
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message).toMatch(/PRODUCTION_AUTH_NOT_CONFIGURED/);
    expect(message).toMatch(/auth/i);
    expect(message).toMatch(/not configured|not wired|not implemented/i);
  });

  it("requireUser surfaces the same production error (never resolves to ADMIN)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(requireUser()).rejects.toThrow(
      /PRODUCTION_AUTH_NOT_CONFIGURED/,
    );
  });
});
