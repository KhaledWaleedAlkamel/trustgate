// LLM-assisted document drafting — the core of repeatable ingestion.
//
// Turns a document's TEXT into a validated IngestionDocumentDraft: the LLM splits
// the text into atomic units and proposes their metadata + the "which articles
// go together" dependency graph; we then validate strictly against the contract.
// The human-verification screen edits whatever the LLM got wrong before approval.
//
// The LLM only proposes structure — validation (schema + controlled topic vocab +
// cross-unit edge resolution) is deterministic, and a required field or unknown
// topic still fails. So an imperfect model can never produce an invalid corpus;
// at worst it produces a draft a human must fix. Language-aware: the document
// language is carried through so Arabic docs slot in once a multilingual embedder
// is wired.

import { TOPICS } from "@/lib/sources/topics";
import {
  IngestionDocumentDraftSchema,
  validateIngestionDraft,
  type IngestionDocumentDraft,
} from "./contract";
import type { DocumentProfile } from "../types";

// Minimal provider seam: returns the raw JSON string the model produced.
export interface DraftProvider {
  complete(systemPrompt: string, userText: string): Promise<string>;
}

export interface DraftFromTextDeps {
  provider: DraftProvider;
}

export interface DraftFromTextInput {
  sourceKey: string;
  name: string;
  fileHash: string;
  profile: DocumentProfile;
  text: string;
  language?: string;
  jurisdiction?: string;
  publisher?: string;
  version?: string;
  sourceUrl?: string;
}

export interface DraftFromTextResult {
  // null when the model output can't be parsed/validated into the contract.
  draft: IngestionDocumentDraft | null;
  // schema problems (fatal → draft null) or cross-unit problems (draft returned
  // for the human to fix). Empty means ready for the verification screen.
  issues: string[];
}

export const DRAFTING_SYSTEM_PROMPT = [
  "You convert the text of a legal/regulatory document into structured source units for a review tool.",
  "Split the document into ATOMIC units — one Article, Control, or Clause each. Do not chunk arbitrarily; follow the document's own structure.",
  "Preserve the EXACT text of each unit. Do not paraphrase, summarize, or translate.",
  "For each unit also decide which other units it depends on or relates to (the dependency graph).",
  "",
  "Return ONLY a JSON object: { \"units\": [ ... ] }. No prose, no markdown fences.",
  "Each unit object:",
  '  "unitKey": string, stable id, uppercase, e.g. "DOC_ART_1" (unique within the document),',
  '  "unitLabel": string, human label, e.g. "Article 1",',
  '  "title": string, a short title for the unit,',
  '  "text": string, the EXACT text of the unit,',
  '  "unitType": one of ARTICLE | SECTION | CHAPTER | CLAUSE | DEFINITIONS | EXAMPLE | EXCEPTION | CONTROL | PARAGRAPH_GROUP | COMBINED_UNIT | CROSS_LAW_CONTEXT,',
  '  "legalWeight": one of BINDING | INTERPRETIVE | ILLUSTRATIVE | INTERNAL_POLICY | CONTEXT_ONLY,',
  '  "topicTags": array of tags chosen ONLY from the controlled list below,',
  '  "isGlobalContext": boolean — true for a definitions/scope unit that underpins others,',
  '  "lifecycleStatus": "ACTIVE" | "REPEALED" | "SUPERSEDED" (default ACTIVE; mark repealed articles REPEALED),',
  '  "dependencies": array of { "toUnitKey": string, "relation": DEFINES|DEPENDS_ON|EXCEPTION_TO|PENALTY_FOR|RELATED_TO|CONTEXT_FOR|CROSS_REFERENCES, "origin": EXPLICIT_REFERENCE|SEMANTIC } — toUnitKey MUST be another unit\'s unitKey in this document.',
  '  Use origin EXPLICIT_REFERENCE when the text literally names another article ("Article (X)"); use SEMANTIC when the topics overlap without a textual reference.',
  "",
  `Controlled topicTags (use only these): ${TOPICS.join(", ")}.`,
].join("\n");

function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(trimmed);
  return fence ? fence[1].trim() : trimmed;
}

export async function draftDocumentFromText(
  deps: DraftFromTextDeps,
  input: DraftFromTextInput,
): Promise<DraftFromTextResult> {
  const raw = await deps.provider.complete(DRAFTING_SYSTEM_PROMPT, input.text);

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFence(raw));
  } catch {
    return { draft: null, issues: ["model output was not valid JSON"] };
  }

  // The document owns the sourceKey; units inherit it. The model is not asked to
  // repeat it per unit, so stamp it on before validation.
  const rawUnits = (parsed as { units?: unknown })?.units;
  const units = Array.isArray(rawUnits)
    ? rawUnits.map((u) =>
        u && typeof u === "object" && !Array.isArray(u)
          ? { ...(u as Record<string, unknown>), sourceKey: input.sourceKey }
          : u,
      )
    : rawUnits;

  const candidate = {
    sourceKey: input.sourceKey,
    name: input.name,
    language: input.language ?? "en",
    jurisdiction: input.jurisdiction,
    publisher: input.publisher,
    version: input.version,
    sourceUrl: input.sourceUrl,
    fileHash: input.fileHash,
    profile: input.profile,
    units,
  };

  const schema = IngestionDocumentDraftSchema.safeParse(candidate);
  if (!schema.success) {
    return {
      draft: null,
      issues: schema.error.issues.map(
        (i) => `${i.path.join(".")}: ${i.message}`,
      ),
    };
  }

  // Schema-valid, but cross-unit edges may still be inconsistent — return the
  // draft anyway so the human-verification screen can fix it.
  const crossIssues = validateIngestionDraft(schema.data);
  return { draft: schema.data, issues: crossIssues };
}
