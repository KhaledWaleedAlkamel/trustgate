import { describe, expect, it } from "vitest";
import { resetEnvCacheForTests } from "@/lib/env";
import {
  DEEPSEEK_PROVIDER_PROMPT_VERSION,
  DEEPSEEK_SYSTEM_PROMPT,
  DeepSeekAdvisoryProvider,
} from "../deepseekProvider";
import { mockAIProvider } from "../mockProvider";
import { aiProviderDisplayName, getAIProviderConfig, makeDefaultAIProvider } from "../provider";
import {
  OPENAI_PROVIDER_PROMPT_VERSION,
  OPENAI_SYSTEM_PROMPT,
  OpenAIAdvisoryProvider,
} from "../openaiProvider";
import type { AIProviderInput } from "../types";
import type { AIProviderDiagnostic } from "../diagnostics";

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
        sourceReferences: [{ source_unit_id: "su_allowed" }, { source_unit_id: "su_invented" }],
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
          citationLabel: "Personal Data Protection Law · Article 19 — Security safeguards",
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
      citationLabel: "Personal Data Protection Law · Article 19 — Security safeguards",
      text: "Approved source unit text.",
    },
  ],
};

const sensitiveInput: AIProviderInput = {
  ...input,
  inputText: "RAW SUBMITTED REVIEW TEXT SHOULD NOT BE LOGGED",
  approvedSourceUnits: [
    {
      ...input.approvedSourceUnits[0],
      text: "RAW SOURCE TEXT SHOULD NOT BE LOGGED",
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
    expect(aiProviderDisplayName(getAIProviderConfig(env()))).toBe("Mock advisory provider");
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

  it("forbids legal-conclusion wording and prefers advisory wording", () => {
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/Wording boundaries/i);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/legal opinion/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/legal basis/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/non-compliance/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/violates/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/full compliance/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/auto-approval/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(/applicable processing basis|applicable basis/);
    expect(OPENAI_SYSTEM_PROMPT).toMatch(
      /review concern|requires reviewer attention|may require review/,
    );
    // Reviewer questions about notice/consent/purpose limitation/disclosure
    // remain explicitly allowed.
    expect(OPENAI_SYSTEM_PROMPT).toMatch(
      /reviewer questions about notice, consent or applicable basis, purpose limitation, disclosure/i,
    );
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

    await expect(provider.run({ ...input, inputText: "   " })).rejects.toThrow(
      "AI_REVIEW_INPUT_EMPTY",
    );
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

  it("adds an Arabic-output directive only when language is 'ar'", async () => {
    const capture = () => {
      let body: any = null;
      const provider = new OpenAIAdvisoryProvider({
        apiKey: "sk-test",
        model: "gpt-test",
        fetcher: (async (_url, init) => {
          body = JSON.parse(String(init?.body));
          return responseFor(validOutput());
        }) as typeof fetch,
      });
      return { provider, body: () => body };
    };

    const en = capture();
    await en.provider.run(input);
    const enSystems = en
      .body()
      .messages.filter((m: { role: string }) => m.role === "system")
      .map((m: { content: string }) => m.content)
      .join("\n");
    expect(enSystems).not.toContain("RESPOND IN ARABIC");

    const ar = capture();
    await ar.provider.run({ ...input, language: "ar" });
    const arSystems = ar
      .body()
      .messages.filter((m: { role: string }) => m.role === "system")
      .map((m: { content: string }) => m.content)
      .join("\n");
    expect(arSystems).toContain("RESPOND IN ARABIC");
    // Keys stay English even in Arabic mode.
    expect(arSystems).toContain("Keep all JSON KEYS");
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
    expect(output.findings[0].sourceReferences).toEqual([{ source_unit_id: "su_allowed" }]);
  });

  it("logs sanitized HTTP failure diagnostics", async () => {
    const diagnostics: AIProviderDiagnostic[] = [];
    const provider = new OpenAIAdvisoryProvider({
      apiKey: "sk-secret",
      model: "gpt-test",
      diagnosticLogger: (diagnostic) => diagnostics.push(diagnostic),
      fetcher: (async () =>
        ({
          ok: false,
          status: 401,
          json: async () => ({
            error: { message: "raw provider response should not be logged" },
          }),
        }) as Response) as typeof fetch,
    });

    await expect(provider.run(sensitiveInput)).rejects.toThrow("OPENAI_PROVIDER_REQUEST_FAILED");

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      provider: "openai",
      model: "gpt-test",
      host: "api.openai.com",
      statusCode: 401,
      category: "http_error",
    });
    const serialized = JSON.stringify(diagnostics);
    expect(serialized).not.toContain("sk-secret");
    expect(serialized).not.toContain("Authorization");
    expect(serialized).not.toContain("RAW SUBMITTED REVIEW TEXT");
    expect(serialized).not.toContain("RAW SOURCE TEXT");
    expect(serialized).not.toContain("raw provider response");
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
    // Same wording-boundary constraints as the OpenAI prompt — both providers
    // share the same AI_ADVISORY_SYSTEM_PROMPT under the hood.
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/Wording boundaries/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/applicable processing basis|applicable basis/);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/review concern|requires reviewer attention/);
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

    await expect(provider.run({ ...input, inputText: "   " })).rejects.toThrow(
      "AI_REVIEW_INPUT_EMPTY",
    );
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
    expect(output.findings[0].sourceReferences).toEqual([{ source_unit_id: "su_allowed" }]);
  });

  it("tolerates null-valued optional fields (LLMs emit null instead of omitting)", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () =>
        responseFor({
          ...validOutput(),
          findings: [
            {
              category: "PRIVACY_CONFIDENTIALITY",
              severity: "YELLOW",
              title: "Retention claim needs review",
              explanation: "Retention may be required in some cases.",
              evidence: null, // strict, non-nullable optional would reject this
              escalationRequired: false,
              sourceReferences: [{ source_unit_id: "su_allowed" }],
            },
          ],
          recommendations: [
            {
              findingTitle: "Retention claim needs review",
              action: "Verify retention basis.",
              saferWording: null,
              ownerRole: "REVIEWER",
            },
          ],
        })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;
    expect(output.findings).toHaveLength(1);
    expect(output.findings[0].title).toBe("Retention claim needs review");
    expect(output.findings[0]).not.toHaveProperty("evidence"); // null dropped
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

    await expect(provider.run(input)).rejects.toThrow("DEEPSEEK_PROVIDER_INVALID_JSON");
  });

  it("logs malformed JSON diagnostics without raw content", async () => {
    const diagnostics: AIProviderDiagnostic[] = [];
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-secret",
      model: "deepseek-test",
      baseUrl: "https://deepseek.example.test/v1",
      diagnosticLogger: (diagnostic) => diagnostics.push(diagnostic),
      fetcher: (async () =>
        ({
          ok: true,
          json: async () => ({
            choices: [
              {
                message: {
                  content: "{malformed json with RAW SUBMITTED REVIEW TEXT SHOULD NOT BE LOGGED",
                },
              },
            ],
          }),
        }) as Response) as typeof fetch,
    });

    await expect(provider.run(sensitiveInput)).rejects.toThrow("DEEPSEEK_PROVIDER_INVALID_JSON");

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      provider: "deepseek",
      model: "deepseek-test",
      host: "deepseek.example.test",
      category: "malformed_json",
    });
    const serialized = JSON.stringify(diagnostics);
    expect(serialized).not.toContain("ds-secret");
    expect(serialized).not.toContain("Authorization");
    expect(serialized).not.toContain("RAW SUBMITTED REVIEW TEXT");
    expect(serialized).not.toContain("RAW SOURCE TEXT");
  });

  it("logs schema validation issue summaries without raw review or source text", async () => {
    const diagnostics: AIProviderDiagnostic[] = [];
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-secret",
      model: "deepseek-test",
      diagnosticLogger: (diagnostic) => diagnostics.push(diagnostic),
      fetcher: (async () =>
        responseFor({
          executiveSummary: 123,
          claims: [],
          findings: [],
          recommendations: [],
          questionsForReviewer: [],
          boundaryNotice: "Advisory only.",
        })) as typeof fetch,
    });

    await expect(provider.run(sensitiveInput)).rejects.toThrow("AI_OUTPUT_INVALID");

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      provider: "deepseek",
      model: "deepseek-test",
      category: "schema_validation",
    });
    expect(diagnostics[0].schemaIssues?.[0]).toMatch(/executiveSummary/i);
    const serialized = JSON.stringify(diagnostics);
    expect(serialized).not.toContain("ds-secret");
    expect(serialized).not.toContain("RAW SUBMITTED REVIEW TEXT");
    expect(serialized).not.toContain("RAW SOURCE TEXT");
  });

  it("converts provider/network errors to a safe configuration error", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => {
        throw new Error("socket exploded");
      }) as typeof fetch,
    });

    await expect(provider.run(input)).rejects.toThrow("DEEPSEEK_PROVIDER_REQUEST_FAILED");
  });
});

describe("AI advisory chat-completion contract", () => {
  it("system prompt names every required top-level schema key", () => {
    for (const key of [
      "executiveSummary",
      "claims",
      "findings",
      "recommendations",
      "questionsForReviewer",
      "boundaryNotice",
    ]) {
      expect(DEEPSEEK_SYSTEM_PROMPT).toContain(key);
      expect(OPENAI_SYSTEM_PROMPT).toContain(key);
    }
  });

  it("system prompt forbids markdown wrapping and external-action / decision fields", () => {
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/no markdown/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/no code fences/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toContain("finalDecision");
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/use \[\]/i);
    expect(DEEPSEEK_SYSTEM_PROMPT).toMatch(/do not invent/i);
  });

  it("requests JSON-object response format on every call", async () => {
    let requestBody: any = null;
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async (_url, init) => {
        requestBody = JSON.parse(String(init?.body));
        return responseFor(validOutput());
      }) as typeof fetch,
    });

    await provider.run(input);

    expect(requestBody.response_format).toEqual({ type: "json_object" });
  });

  it("unwraps a harmless { result: { ... } } envelope", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => responseFor({ result: validOutput() })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;
    expect(output.executiveSummary).toBe("Advisory summary.");
    expect(output.findings).toHaveLength(1);
  });

  it("unwraps { output: { ... } } and { advisory: { ... } } envelopes", async () => {
    for (const wrapperKey of ["output", "advisory"] as const) {
      const provider = new DeepSeekAdvisoryProvider({
        apiKey: "ds-test",
        fetcher: (async () => responseFor({ [wrapperKey]: validOutput() })) as typeof fetch,
      });
      const result = await provider.run(input);
      const output = result.output as ReturnType<typeof validOutput>;
      expect(output.executiveSummary).toBe("Advisory summary.");
    }
  });

  it("leaves correctly-shaped top-level output alone (no double unwrap)", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => responseFor(validOutput())) as typeof fetch,
    });
    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;
    expect(output.executiveSummary).toBe("Advisory summary.");
  });

  it("does not unwrap unknown wrapper keys", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => responseFor({ data: validOutput() })) as typeof fetch,
    });

    // `data` is not a recognized harmless envelope, so the response stays
    // wrapped and strict schema validation rejects it.
    await expect(provider.run(input)).rejects.toThrow("AI_OUTPUT_INVALID");
  });

  it("still strips finalDecision after unwrapping an envelope", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () =>
        responseFor({
          result: {
            ...validOutput(),
            finalDecision: "APPROVED_FOR_USE",
          },
        })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;
    expect(JSON.stringify(output)).not.toContain("finalDecision");
    expect(JSON.stringify(output)).not.toContain("APPROVED_FOR_USE");
  });

  it("still filters invented source_unit_id values after unwrapping", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () => responseFor({ advisory: validOutput() })) as typeof fetch,
    });

    const result = await provider.run(input);
    const output = result.output as ReturnType<typeof validOutput>;
    expect(output.findings[0].sourceReferences).toEqual([{ source_unit_id: "su_allowed" }]);
  });

  it("rejects malformed JSON wrapped in an envelope without surfacing raw content", async () => {
    const provider = new DeepSeekAdvisoryProvider({
      apiKey: "ds-test",
      fetcher: (async () =>
        ({
          ok: true,
          json: async () => ({
            choices: [{ message: { content: "{result: not-json" } }],
          }),
        }) as Response) as typeof fetch,
    });

    await expect(provider.run(input)).rejects.toThrow("DEEPSEEK_PROVIDER_INVALID_JSON");
  });
});
