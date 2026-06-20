// Auth gate behavior for getCurrentUser/requireUser.
//
// Real auth (signed-cookie sessions) is now wired, so the contract changed:
//   - Dev/test: hardcoded demo user by default (existing suite + local work),
//     or null when DEMO_AUTH_ENABLED=false.
//   - Production WITH real auth configured (SESSION_SECRET present): an
//     anonymous request returns null → caller redirects to /login. It must
//     NEVER receive the hardcoded demo admin.
//   - Production WITHOUT real auth configured (no SESSION_SECRET): the safety
//     gate still fails loudly with PRODUCTION_AUTH_NOT_CONFIGURED.
//
// (Authenticated production requests — valid cookie → real user — are covered by
// the token tests in tests/auth/sessionToken.test.ts and the auth service
// tests; here we lock down the no-session gate behavior.)

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getCurrentUser, requireUser } from "@/lib/auth/session";

describe("getCurrentUser / requireUser — auth gate", () => {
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

  it("returns the demo user in test mode by default (existing suite stays green)", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DEMO_AUTH_ENABLED", "");
    const user = await getCurrentUser();
    expect(user).not.toBeNull();
    expect(user!.role).toBe("ADMIN");
  });

  it("returns null in development when DEMO_AUTH_ENABLED is explicitly 'false'", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DEMO_AUTH_ENABLED", "false");
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null (never the demo admin) in production with no session cookie", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    // even if someone tries to force the demo session on:
    vi.stubEnv("DEMO_AUTH_ENABLED", "true");
    expect(await getCurrentUser()).toBeNull();
  });

  it("requireUser throws UNAUTHENTICATED (not ADMIN) in production with no session", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    await expect(requireUser()).rejects.toThrow(/UNAUTHENTICATED/);
  });

  it("safety gate: throws PRODUCTION_AUTH_NOT_CONFIGURED when SESSION_SECRET is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "");
    await expect(getCurrentUser()).rejects.toThrow(
      /PRODUCTION_AUTH_NOT_CONFIGURED/,
    );
  });
});
