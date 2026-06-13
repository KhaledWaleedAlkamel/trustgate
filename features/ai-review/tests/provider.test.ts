import { describe, expect, it } from "vitest";
import { resetEnvCacheForTests } from "@/lib/env";
import {
  DEEPSEEK_PROVIDER_PROMPT_VERSION,
  DEEPSEEK_SYSTEM_PROMPT,
  DeepSeekAdvisoryProvider,
} from "../deepseekProvider";
import { mockAIProvider } from "../mockProvider";
import {
  aiProviderDisplayName,
  getAIProviderConfig,
  makeDefaultAIProvider,
} from "../provider";
import {
  OPENAI_PROVIDER_PROMPT_VERSION,
  OPENAI_SYSTEM_PROMPT,
  OpenAIAdvisoryProvider,
} from "../openaiProvider";
import type { AIProviderInput } from "../types";

const VALID_DB = "postgresql://u:p@localhost:5432/db?schema=public";
const VALID_SECRET = "a".repeat(40);

function env(overrides: Record<string, string | undefined> = {}) {
  return {
    DATABASE_URL: VALID_DB,
    SESSION_SECRET: VALID_SECRET,
    ALLOWED_ORIGINS: "",
    NODE_ENV: "test",
    ...overrides,
  } as NodeJS.ProcessEnv;
}

function validOutput() {
  return {
    executiveSummary: "Advisory summary.",
    claims: [],
    findings: [
      {
        category: "PRIVACY_CONFIDENTIALITY",
        severity: "YELLOW",
        title: "Personal data safeguards claim needs review",
        explanation: "Review support only.",
        escalationRequired: false,
        sourceReferences: [
          { source_unit_id: "su_allowed" },
          { source_unit_id: "su_invented" },
        ],
      },
    ],
    recommendations: [],
    questionsForReviewer: [],
    boundaryNotice: "Advisory support only. Human reviewer decides.",
  };
}

const input: AIProviderInput = {
  reviewRequestId: "rev_1",
  inputText: "We protect customer personal data.",
  mode: "PUBLIC_CLAIMS_REVIEW",
  audience: "Public",
  ruleFindings: [
    {
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      title: "Personal data safeguards claim needs review",
      explanation: "Review support only.",
      evidence: "We protect customer personal data.",
      approvedSourceUnits: [
        {
          sourceUnitId: "su_allowed",
          unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
          title: "Security safeguards",
          sourceName: "Personal Data Protection Law",
          citationLabel:
            "Personal Data Protection Law · Article 19 — Security safeguards",
          text: "Approved source unit text.",
        },
      ],
    },
  ],
  approvedSourceUnits: [
    {
      sourceUnitId: "su_allowed",
      unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      title: "Security safeguards",
      sourceName: "Personal Data Protection Law",
      citationLabel:
        "Personal Data Protection Law · Article 19 — Security safeguards",
      text: "Approved source unit text.",
    },
  ],
};

function responseFor(output: unknown): Response {
  return {
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(output) } }],
      usage: { prompt_tokens: 42, completion_tokens: 24 },
    }),
  } as Response;
}

describe("AI provider configuration", () => {
  it("defaults to mock mode", () => {
    resetEnvCacheForTests();
    expect(getAIProviderConfig(env())).toEqual({ mode: "mock", model: null });
    resetEnvCacheForTests();
    expect(makeDefaultAIProvider(env())).toBe(mockAIProvider);
    resetEnvCacheForTests();
    expect(aiProviderDisplayName(getAIProviderConfig(env()))).toBe(
      "Mock advisory provider",
    );
  });

  it("creates OpenAI provider only when openai mode is configured", () => {
    resetEnvCacheForTests();
    const configured = env({
      AI_MODE: "openai",
      OPENAI_API_KEY: "sk-test",
      OPENAI_MODEL: "gpt-test",
    });
    expect(getAIProviderConfig(configured)).toEqual({
      mode: "openai",
      model: "gpt-test",
    });
    resetEnvCacheForTests();
    expect(makeDefaultAIProvider(configured)).toBeInstanceOf(OpenAIAdvisoryProvider);
  });

  it("creates DeepSeek provider only when deepseek mode is configured", () => {
    resetEnvCacheForTests();
    const configured = env({
      AI_MODE: "deepseek",
      DEEPSEEK_API_KEY: "ds-test",
      DEEPSEEK_MODEL: "deepseek-test",
    });
    expect(getAIProviderConfig(configured)).toEqual({
      mode: "deepseek",
      model: "deepseek-test",
    });
    resetEnvCacheForTests();
    expect(makeDefaultAIProvider(configured)).toBeInstanceOf(DeepSeekAdvisoryProvider);
    resetEnvCacheForTests();
    expect(aiProviderDisplayName(getAIProviderConfig(configured))).toBe(
      "DeepSeek advisory provider",
    );
  });
});

describe("OpenAIAdvisoryProvider", () => {
  it("has a strict advisory system prompt", () => {
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/advisory review support only/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Do not provide legal advice/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Do not certify compliance/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Do not approve or reject/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Use only the provided approved source units/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Human reviewer records the final internal decision/i);
  });

  it("does not call OpenAI for empty review text", async () => {
    let called = false;
    const provider = new OpenAIAdvisoryProvider({
      apiKey: "sk-test",
      fetcher: (async () => {
        called = true;
        return responseFor(validOutput());
      }) as typeof fetch,
    });

    await expect(
      provider.run({ ...input, inputText: "   " }),
    ).rejects.toThrow("AI_REVIEW_INPUT_EMPTY");
    expect(called).toBe(false);
  });

  it("sends only review text, deterministic findings, and approved source units", async () => {
    let requestBody: any = null;
    const provider = new OpenAIAdvisoryProvider({
      apiKey: "sk-secret",
      model: "gpt-test",
      fetcher: (async (_url, init) => {
        requestBody = JSON.parse(String(init?.body));
        return responseFor(validOutput());
      }) as typeof fetch,
    });

    const result = await provider.run(input);

    expect(result.model).toBe("gpt-test");
    expect(result.promptVersion).toBe(OPENAI_PROVIDER_PROMPT_VERSION);
    const userMessage = requestBody.messages.find(
      (message: { role: string }) => message.role === "user",
    );
    const payload = JSON.parse(userMessage.content);
    expect(Object.keys(payload)).toEqual([
      "review",
      "deterministicFindings",
      "approvedSourceUnits",
    ]);
    expect(payload.review.inputText).toBe(input.inputText);
    expect(payload.approvedSourceUnits).toEqual([
      expect.objectContaining({
        source_unit_id: "su_allowed",
        unit_key: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      }),
    ]);
    expect(JSON.stringify(requestBody)).not.toContain("sk-secret");
  });

  it("strips forbidden decision fields and invented source_unit_id references", async () => {
    const provider = new OpenAIAdvisoryProvider({
      apiKey: "sk-test",
      fetcher: (async () =>
        responseFor({
          ...validOutput(),
          finalDecision: "APPROVED_FOR_USE",
          approvalState: "APPROVED",
        })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;

    expect(JSON.stringify(output)).not.toContain("finalDecision");
    expect(JSON.stringify(output)).not.toContain("APPROVED_FOR_USE");
    expect(output.findings[0].sourceReferences).toEqual([
      { source_unit_id: "su_allowed" },
    ]);
  });
});

describe("DeepSeekAdvisoryProvider", () => {
  it("uses the same strict advisory system prompt", () => {
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/advisory review support only/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Do not provide legal advice/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Do not certify compliance/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Do not approve or reject/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Use only the provided approved source units/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Human reviewer records the final internal decision/i);
  });

  it("does not call DeepSeek for empty review text", async () => {
    let called = false;
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => {
        called = true;
        return responseFor(validOutput());
      }) as typeof fetch,
    });

    await expect(
      provider.run({ ...input, inputText: "   " }),
    ).rejects.toThrow("AI_REVIEW_INPUT_EMPTY");
    expect(called).toBe(false);
  });

  it("sends only review text, deterministic findings, and approved source units", async () => {
    let requestUrl = "";
    let requestBody: any = null;
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-secret",
      model: "deepseek-test",
      baseUrl: "https://deepseek.example.test/",
      fetcher: (async (url, init) => {
        requestUrl = String(url);
        requestBody = JSON.parse(String(init?.body));
        return responseFor(validOutput());
      }) as typeof fetch,
    });

    const result = await provider.run(input);

    expect(requestUrl).toBe("https://deepseek.example.test/chat/completions");
    expect(result.model).toBe("deepseek-test");
    expect(result.promptVersion).toBe(DEEPSEEK_PROVIDER_PROMPT_VERSION);
    const userMessage = requestBody.messages.find(
      (message: { role: string }) => message.role === "user",
    );
    const payload = JSON.parse(userMessage.content);
    expect(Object.keys(payload)).toEqual([
      "review",
      "deterministicFindings",
      "approvedSourceUnits",
    ]);
    expect(payload.review.inputText).toBe(input.inputText);
    expect(payload.approvedSourceUnits).toEqual([
      expect.objectContaining({
        source_unit_id: "su_allowed",
        unit_key: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
      }),
    ]);
    expect(JSON.stringify(requestBody)).not.toContain("ds-secret");
  });

  it("strips forbidden decision fields, approval state, and invented source_unit_id references", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () =>
        responseFor({
          ...validOutput(),
          finalDecision: "APPROVED_FOR_USE",
          approvalState: "APPROVED",
        })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;

    expect(JSON.stringify(output)).not.toContain("finalDecision");
    expect(JSON.stringify(output)).not.toContain("approvalState");
    expect(JSON.stringify(output)).not.toContain("APPROVED_FOR_USE");
    expect(output.findings[0].sourceReferences).toEqual([
      { source_unit_id: "su_allowed" },
    ]);
  });

  it("rejects malformed JSON safely", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () =>
        ({
          ok: true,
          json: async () => ({
            choices: [{ message: { content: "{not-json" } }],
          }),
        }) as Response) as typeof fetch,
    });

    await expect(provider.run(input)).rejects.toThrow(
      "DEEPSEEK_PROVIDER_INVALID_JSON",
    );
  });

  it("converts provider/network errors to a safe configuration error", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => {
        throw new Error("socket exploded");
      }) as typeof fetch,
    });

    await expect(provider.run(input)).rejects.toThrow(
      "DEEPSEEK_PROVIDER_REQUEST_FAILED",
    );
  });
});
