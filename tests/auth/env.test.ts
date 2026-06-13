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

describe("env validation — AI provider mode", () => {
  it("defaults AI_MODE to mock and does not require OPENAI_API_KEY", () => {
    const result = parseEnv(baseEnv());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.AI_MODE).toBe("mock");
      expect(result.data.OPENAI_MODEL).toBe("gpt-4o-mini");
      expect(result.data.DEEPSEEK_MODEL).toBe("deepseek-chat");
      expect(result.data.DEEPSEEK_BASE_URL).toBe("https://api.deepseek.com");
    }
  });

  it("accepts explicit mock mode without OPENAI_API_KEY", () => {
    const result = parseEnv(baseEnv({ AI_MODE: "mock" }));
    expect(result.success).toBe(true);
  });

  it("rejects openai mode without OPENAI_API_KEY", () => {
    const result = parseEnv(baseEnv({ AI_MODE: "openai" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) =>
        i.path.includes("OPENAI_API_KEY"),
      );
      expect(issue).toBeDefined();
      expect(issue!.message).toMatch(/OPENAI_API_KEY is required/i);
    }
  });

  it("accepts openai mode with server-side key and default model", () => {
    const result = parseEnv(
      baseEnv({ AI_MODE: "openai", OPENAI_API_KEY: "sk-test" }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.AI_MODE).toBe("openai");
      expect(result.data.OPENAI_MODEL).toBe("gpt-4o-mini");
    }
  });

  it("openai mode does not require DEEPSEEK_API_KEY", () => {
    const result = parseEnv(
      baseEnv({ AI_MODE: "openai", OPENAI_API_KEY: "sk-test" }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts OPENAI_MODEL override in openai mode", () => {
    const result = parseEnv(
      baseEnv({
        AI_MODE: "openai",
        OPENAI_API_KEY: "sk-test",
        OPENAI_MODEL: "gpt-test",
      }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.OPENAI_MODEL).toBe("gpt-test");
    }
  });

  it("rejects deepseek mode without DEEPSEEK_API_KEY", () => {
    const result = parseEnv(baseEnv({ AI_MODE: "deepseek" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) =>
        i.path.includes("DEEPSEEK_API_KEY"),
      );
      expect(issue).toBeDefined();
      expect(issue!.message).toMatch(/DEEPSEEK_API_KEY is required/i);
    }
  });

  it("deepseek mode does not require OPENAI_API_KEY", () => {
    const result = parseEnv(
      baseEnv({ AI_MODE: "deepseek", DEEPSEEK_API_KEY: "ds-test" }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.AI_MODE).toBe("deepseek");
      expect(result.data.DEEPSEEK_MODEL).toBe("deepseek-chat");
      expect(result.data.DEEPSEEK_BASE_URL).toBe("https://api.deepseek.com");
    }
  });

  it("accepts DeepSeek model and base URL overrides", () => {
    const result = parseEnv(
      baseEnv({
        AI_MODE: "deepseek",
        DEEPSEEK_API_KEY: "ds-test",
        DEEPSEEK_MODEL: "deepseek-reasoner",
        DEEPSEEK_BASE_URL: "https://deepseek.example.test",
      }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.DEEPSEEK_MODEL).toBe("deepseek-reasoner");
      expect(result.data.DEEPSEEK_BASE_URL).toBe("https://deepseek.example.test");
    }
  });

  it("rejects unknown AI_MODE", () => {
    const result = parseEnv(baseEnv({ AI_MODE: "bogus" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path.includes("AI_MODE"));
      expect(issue).toBeDefined();
    }
  });
});
