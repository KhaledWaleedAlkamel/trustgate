// Env-level guard: DEMO_AUTH_ENABLED must not be allowed to be "true" in
// production. A misconfigured deploy that sets it on by accident should fail
// loud at env load, not at first user request.

import { describe, it, expect } from "vitest";
import { parseEnv } from "@/lib/env";

const VALID_DB = "postgresql://u:p@localhost:5432/db?schema=public";
const VALID_SECRET = "a".repeat(40);

function baseEnv(overrides: Record<string, string | undefined> = {}) {
  return {
    DATABASE_URL: VALID_DB,
    SESSION_SECRET: VALID_SECRET,
    ALLOWED_ORIGINS: "",
    NODE_ENV: "development",
    ...overrides,
  };
}

describe("env validation — DEMO_AUTH_ENABLED policy", () => {
  it("accepts DEMO_AUTH_ENABLED unset in production", () => {
    const result = parseEnv(baseEnv({ NODE_ENV: "production" }));
    expect(result.success).toBe(true);
  });

  it("accepts DEMO_AUTH_ENABLED='false' in production", () => {
    const result = parseEnv(
      baseEnv({ NODE_ENV: "production", DEMO_AUTH_ENABLED: "false" }),
    );
    expect(result.success).toBe(true);
  });

  it("rejects DEMO_AUTH_ENABLED='true' in production", () => {
    const result = parseEnv(
      baseEnv({ NODE_ENV: "production", DEMO_AUTH_ENABLED: "true" }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) =>
        i.path.includes("DEMO_AUTH_ENABLED"),
      );
      expect(issue).toBeDefined();
      expect(issue!.message).toMatch(/production/i);
    }
  });

  it("accepts DEMO_AUTH_ENABLED='true' in development", () => {
    const result = parseEnv(
      baseEnv({ NODE_ENV: "development", DEMO_AUTH_ENABLED: "true" }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts DEMO_AUTH_ENABLED='false' in development", () => {
    const result = parseEnv(
      baseEnv({ NODE_ENV: "development", DEMO_AUTH_ENABLED: "false" }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts DEMO_AUTH_ENABLED='false' in test", () => {
    const result = parseEnv(
      baseEnv({ NODE_ENV: "test", DEMO_AUTH_ENABLED: "false" }),
    );
    expect(result.success).toBe(true);
  });
});
