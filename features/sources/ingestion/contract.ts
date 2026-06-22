// Ingestion contract.
//
// The data shape every ingested document must conform to before it can be
// persisted as retrievable source units. The golden PDPL fixture (Step 2) and,
// later, the LLM-assisted extractor (doc #2+) both produce this shape. Keeping
// the contract here means the human-verification gate, persistence, and the
// extractor all validate against one definition.
//
// Pure: no DB, no AI, no network. Mirrors the string-union types in
// features/sources/types.ts and the Zod style in features/sources/schemas.ts.

import { z } from "zod";
import { isTopic } from "@/lib/sources/topics";
import { DocumentProfileSchema } from "../schemas";

export const UnitTypeSchema = z.enum([
  "ARTICLE",
  "SECTION",
  "CHAPTER",
  "CLAUSE",
  "DEFINITIONS",
  "EXAMPLE",
  "EXCEPTION",
  "CONTROL",
  "PARAGRAPH_GROUP",
  "COMBINED_UNIT",
  "CROSS_LAW_CONTEXT",
]);

export const LegalWeightSchema = z.enum([
  "BINDING",
  "INTERPRETIVE",
  "ILLUSTRATIVE",
  "INTERNAL_POLICY",
  "CONTEXT_ONLY",
]);

export const DependencyRelationSchema = z.enum([
  "DEFINES",
  "DEPENDS_ON",
  "EXCEPTION_TO",
  "PENALTY_FOR",
  "RELATED_TO",
  "CONTEXT_FOR",
  "CROSS_REFERENCES",
]);

// Where an edge came from. Captures the two distinct link kinds:
//   EXPLICIT_REFERENCE — the text literally names another article ("Article (X)");
//                        extracted deterministically.
//   SEMANTIC           — no textual reference, but the meaning overlaps; surfaced
//                        by embeddings.
//   MANUAL             — added by a human reviewer.
export const EdgeOriginSchema = z.enum(["EXPLICIT_REFERENCE", "SEMANTIC", "MANUAL"]);

export const LifecycleStatusSchema = z.enum(["ACTIVE", "REPEALED", "SUPERSEDED"]);

export const TopicTagSchema = z
  .string()
  .refine(isTopic, { message: "unknown topic tag (not in controlled vocabulary)" });

export const UnitDependencySchema = z.object({
  toUnitKey: z.string().min(1),
  relation: DependencyRelationSchema,
  origin: EdgeOriginSchema,
  crossDoc: z.boolean().default(false),
  note: z.string().optional(),
});

export const SourceUnitDraftSchema = z.object({
  sourceKey: z.string().min(1),
  unitKey: z.string().min(1),
  unitLabel: z.string().min(1),
  title: z.string().min(1),
  text: z.string().min(1),
  // Parallel Arabic title/text (Phase 2 bilingual citations). Optional — a unit
  // is fully valid English-only; Arabic is backfilled per doc from the official
  // Arabic edition. Display-only; never embedded.
  titleAr: z.string().optional(),
  textAr: z.string().optional(),
  unitType: UnitTypeSchema,
  legalWeight: LegalWeightSchema,
  topicTags: z.array(TopicTagSchema),
  isGlobalContext: z.boolean().default(false),
  lifecycleStatus: LifecycleStatusSchema.default("ACTIVE"),
  pageStart: z.number().int().positive().optional(),
  pageEnd: z.number().int().positive().optional(),
  dependencies: z.array(UnitDependencySchema).default([]),
});

export const IngestionDocumentDraftSchema = z.object({
  sourceKey: z.string().min(1),
  name: z.string().min(1),
  // Document language (BCP-47-ish: "en", "ar"). Carried through ingestion so the
  // corpus is bilingual-aware before Arabic retrieval is activated (which is a
  // separate embedder swap). Defaults to English.
  language: z.string().default("en"),
  jurisdiction: z.string().optional(),
  publisher: z.string().optional(),
  version: z.string().optional(),
  effectiveDate: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  fileHash: z.string().min(1),
  profile: DocumentProfileSchema,
  units: z.array(SourceUnitDraftSchema).min(1),
});

// Output types (defaults applied — every field present). Use after .parse().
export type SourceUnitDraft = z.infer<typeof SourceUnitDraftSchema>;
export type IngestionDocumentDraft = z.infer<typeof IngestionDocumentDraftSchema>;
export type UnitDependency = z.infer<typeof UnitDependencySchema>;

// Input types (defaulted fields optional). Use when hand-authoring a draft
// literal, e.g. the golden fixture, before it is parsed.
export type SourceUnitDraftInput = z.input<typeof SourceUnitDraftSchema>;
export type IngestionDocumentDraftInput = z.input<typeof IngestionDocumentDraftSchema>;

// Cross-unit invariants that a single-unit schema cannot express. Returns a list
// of human-readable problems; an empty array means the draft is internally
// consistent. This is the deterministic spine of the human-verification gate.
export function validateIngestionDraft(draft: IngestionDocumentDraft): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const unit of draft.units) {
    if (seen.has(unit.unitKey)) {
      errors.push(`duplicate unitKey: ${unit.unitKey}`);
    }
    seen.add(unit.unitKey);
  }

  for (const unit of draft.units) {
    for (const dep of unit.dependencies) {
      if (dep.crossDoc) continue; // resolved against other documents, not here
      if (!seen.has(dep.toUnitKey)) {
        errors.push(`unresolved dependency: ${unit.unitKey} -> ${dep.toUnitKey} (${dep.relation})`);
      }
    }
  }

  return errors;
}
