// Query translation for the Arabic-input retrieval bridge.
//
// The on-device embedder is English-only, so an Arabic query is translated to
// English purely to compute its vector. Uses the same chat-completion endpoint
// as the advisory provider (DeepSeek / OpenAI) but with a terse translate prompt
// and plain-text output. This is the ONE place input text leaves the machine for
// retrieval; it only runs when the detector flags Arabic, and only the vector is
// derived from it — the original wording is what gets displayed and reviewed.

import { loadEnv } from "@/lib/env";

const TRANSLATE_SYSTEM_PROMPT = [
  "You are a translator.",
  "Translate the user's text into clear, natural English.",
  "Output ONLY the English translation — no preamble, notes, or quotes.",
  "Preserve meaning, names, numbers, and any article or section references.",
].join("\n");

export interface ChatTranslatorOptions {
  apiKey: string;
  model: string;
  endpoint: string; // full chat-completions URL
  fetcher?: typeof fetch;
}

interface ChatResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

export function makeChatTranslator(opts: ChatTranslatorOptions): (text: string) => Promise<string> {
  const fetcher = opts.fetcher ?? fetch;
  return async function toEnglish(text: string): Promise<string> {
    const res = await fetcher(opts.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: opts.model,
        temperature: 0,
        messages: [
          { role: "system", content: TRANSLATE_SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) throw new Error("QUERY_TRANSLATION_REQUEST_FAILED");
    const json = (await res.json()) as ChatResponse;
    const out = json.choices?.[0]?.message?.content;
    if (!out || !out.trim()) throw new Error("QUERY_TRANSLATION_EMPTY");
    return out.trim();
  };
}

function chatCompletionsEndpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

// Resolve a translator from the active AI provider env, mirroring
// makeDefaultAIProvider. When no usable provider is configured (mock mode, or
// missing key) it returns an identity passthrough so retrieval never breaks —
// the translating embedder then just embeds the original text.
export function makeDefaultQueryTranslator(
  source: NodeJS.ProcessEnv = process.env,
): (text: string) => Promise<string> {
  const env = loadEnv(source);
  if (env.AI_MODE === "deepseek" && env.DEEPSEEK_API_KEY) {
    return makeChatTranslator({
      apiKey: env.DEEPSEEK_API_KEY,
      model: env.DEEPSEEK_MODEL,
      endpoint: chatCompletionsEndpoint(env.DEEPSEEK_BASE_URL),
    });
  }
  if (env.AI_MODE === "openai" && env.OPENAI_API_KEY) {
    return makeChatTranslator({
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL,
      endpoint: "https://api.openai.com/v1/chat/completions",
    });
  }
  return async (text: string) => text; // no external translation configured
}
