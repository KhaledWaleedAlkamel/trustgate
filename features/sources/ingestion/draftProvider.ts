// Default drafting provider — a JSON chat-completion call to the configured LLM
// (DeepSeek or OpenAI), used by the ingestion pipeline to draft units from text.
// Kept separate from the ai-review providers because drafting has its own
// prompt/output contract (DraftProvider in draftFromText.ts).

import { loadEnv } from "@/lib/env";
import type { DraftProvider } from "./draftFromText";

function chatEndpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

export function makeDefaultDraftProvider(
  source: NodeJS.ProcessEnv = process.env,
): DraftProvider {
  const env = loadEnv(source);
  const deepseek = env.AI_MODE === "deepseek";
  const apiKey = deepseek ? env.DEEPSEEK_API_KEY : env.OPENAI_API_KEY;
  const model =
    (deepseek ? env.DEEPSEEK_MODEL : env.OPENAI_MODEL) ??
    (deepseek ? "deepseek-chat" : "gpt-4o-mini");
  const url = deepseek
    ? chatEndpoint(env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com")
    : "https://api.openai.com/v1/chat/completions";

  if (!apiKey) throw new Error("DRAFT_PROVIDER_API_KEY_REQUIRED");

  return {
    async complete(systemPrompt, userText) {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userText },
          ],
        }),
      });
      if (!res.ok) throw new Error(`DRAFT_PROVIDER_HTTP_${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return json.choices?.[0]?.message?.content ?? "";
    },
  };
}
