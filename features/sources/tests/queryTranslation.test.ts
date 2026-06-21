import { describe, it, expect, vi } from "vitest";
import { makeChatTranslator } from "@/lib/sources/queryTranslation";

function okResponse(content: string) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const OPTS = {
  apiKey: "sk-test",
  model: "deepseek-chat",
  endpoint: "https://api.deepseek.com/chat/completions",
};

describe("makeChatTranslator", () => {
  it("sends the text to the chat endpoint with auth and returns the translation", async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      okResponse("We will sell your data to partners."),
    );
    const translate = makeChatTranslator({ ...OPTS, fetcher });

    const out = await translate("سنبيع بياناتك لشركائنا");

    expect(out).toBe("We will sell your data to partners.");
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe(OPTS.endpoint);
    expect(init?.method).toBe("POST");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk-test");
    // The Arabic source text must be in the request body.
    expect(String(init?.body)).toContain("سنبيع بياناتك لشركائنا");
  });

  it("trims surrounding whitespace from the model output", async () => {
    const fetcher = vi.fn(async () => okResponse("  English text  \n"));
    const translate = makeChatTranslator({ ...OPTS, fetcher });
    expect(await translate("نص")).toBe("English text");
  });

  it("throws on a non-OK HTTP response", async () => {
    const fetcher = vi.fn(async () => new Response("nope", { status: 500 }));
    const translate = makeChatTranslator({ ...OPTS, fetcher });
    await expect(translate("نص")).rejects.toThrow();
  });

  it("throws when the model returns empty content", async () => {
    const fetcher = vi.fn(async () => okResponse(""));
    const translate = makeChatTranslator({ ...OPTS, fetcher });
    await expect(translate("نص")).rejects.toThrow();
  });
});
