// Deterministic rule-derived metadata. v1 covers only the PDPL Article 10
// purpose-change rule. All tags are simple booleans, derived from substring
// tests over the rule's already-captured matchedText evidence. No semantic
// extraction. No AI. No measured risk score.
//
// The render layer must Zod-re-parse the stored JSON. The DB column is
// `Json?`; trust nothing without parsing.

import { z } from "zod";

export const PDPL_ARTICLE_10_PROFILE = "PDPL_ARTICLE_10_PURPOSE_CHANGE";

export const FindingMetadataSchema = z
  .object({
    profile: z.literal(PDPL_ARTICLE_10_PROFILE),
    tags: z
      .object({
        personalDataDetected: z.boolean(),
        originalCollectionContextDetected: z.boolean(),
        futurePurposeDetected: z.boolean(),
        marketingUseDetected: z.boolean(),
        analyticsUseDetected: z.boolean(),
        partnerImplicationDetected: z.boolean(),
        purposeExpansionDetected: z.boolean(),
        noticeQuestionRaised: z.boolean(),
      })
      .strict(),
    detectedSignals: z.array(z.string().min(1).max(120)).max(20),
    reviewerFocus: z.array(z.string().min(1).max(80)).max(10),
  })
  .strict();

export type FindingMetadata = z.infer<typeof FindingMetadataSchema>;

// Rule id the v1 metadata extractor handles. Defined here to keep the
// coupling explicit; analyze.ts checks against this constant.
export const PDPL_ARTICLE_10_RULE_ID = "PC.PERSONAL_DATA_PURPOSE_CHANGE";

// Detected-signal phrases we look for, in order. Each entry is a literal
// lowercase substring to test against the lowercased matched text. We
// preserve the original (raw) casing in the output if found.
const SIGNAL_PHRASES = [
  "customer personal data",
  "personal data",
  "customer information",
  "collected during account setup",
  "collected for account setup",
  "account setup",
  "future marketing",
  "marketing",
  "analytics",
  "partner recommendations",
  "partners",
  "third party",
  "third-party",
  "new product features",
  "product improvement",
];

function findRawSpan(haystack: string, needleLower: string): string | null {
  const lower = haystack.toLowerCase();
  const idx = lower.indexOf(needleLower);
  if (idx === -1) return null;
  return haystack.slice(idx, idx + needleLower.length);
}

export function extractPdplArticle10PurposeChangeMetadata(
  ruleId: string,
  matchedText: string,
): FindingMetadata | null {
  if (ruleId !== PDPL_ARTICLE_10_RULE_ID) return null;
  if (!matchedText) return null;

  const lower = matchedText.toLowerCase();

  const personalDataDetected =
    /\b(?:customer\s+(?:personal\s+)?data|personal\s+data|customer\s+information)\b/.test(
      lower,
    );

  const originalCollectionContextDetected =
    /\b(?:collected\s+for|collected\s+during|collected\s+at|account\s+setup|registration|sign[-\s]?up)\b/.test(
      lower,
    );

  const futurePurposeDetected =
    /\b(?:future|other\s+purposes?|different\s+purposes?|new\s+purposes?|additional\s+purposes?)\b/.test(
      lower,
    );

  const marketingUseDetected = /\bmarketing\b/.test(lower);
  const analyticsUseDetected = /\banalytics\b/.test(lower);

  const partnerImplicationDetected =
    /\b(?:partners?|third[-\s]?part(?:y|ies)|shared?\s+with|disclos)/.test(
      lower,
    );

  // The rule fires on purpose change. Treat the tag as supported when the
  // matched text actually carries the two halves of the expansion: an
  // original collection context AND at least one new-purpose indicator.
  const purposeExpansionDetected =
    originalCollectionContextDetected &&
    (futurePurposeDetected ||
      marketingUseDetected ||
      analyticsUseDetected ||
      partnerImplicationDetected);

  // The rule's own explanation raises the purpose-limitation question, so
  // when the rule fires the notice-at-collection question is on the table.
  // This stays honest because the tag is keyed to the rule firing, not to
  // any free-text inference.
  const noticeQuestionRaised = true;

  const detectedSignals: string[] = [];
  const seen = new Set<string>();
  for (const phrase of SIGNAL_PHRASES) {
    const raw = findRawSpan(matchedText, phrase);
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    detectedSignals.push(raw);
  }

  const reviewerFocus: string[] = [
    "Original collection context",
    "New proposed purposes",
    "Notice at collection",
    "Consent or applicable basis",
  ];
  if (partnerImplicationDetected) reviewerFocus.push("Partner-related use");

  const metadata: FindingMetadata = {
    profile: PDPL_ARTICLE_10_PROFILE,
    tags: {
      personalDataDetected,
      originalCollectionContextDetected,
      futurePurposeDetected,
      marketingUseDetected,
      analyticsUseDetected,
      partnerImplicationDetected,
      purposeExpansionDetected,
      noticeQuestionRaised,
    },
    detectedSignals,
    reviewerFocus,
  };

  // Validate before returning so callers can persist directly.
  return FindingMetadataSchema.parse(metadata);
}

// Render-side parser. Accepts the raw Json column value (unknown). Returns
// null on shape mismatch — the UI then renders nothing rather than guessing.
export function parseFindingMetadata(value: unknown): FindingMetadata | null {
  if (value == null) return null;
  const result = FindingMetadataSchema.safeParse(value);
  return result.success ? result.data : null;
}

// Human-readable labels for the boolean tags. Render layer maps over these
// in a stable order and only shows tags whose value is true.
export const TAG_LABELS: Array<{ key: keyof FindingMetadata["tags"]; label: string }> = [
  { key: "personalDataDetected", label: "Personal data detected" },
  {
    key: "originalCollectionContextDetected",
    label: "Original collection context detected",
  },
  { key: "futurePurposeDetected", label: "Future purpose detected" },
  { key: "marketingUseDetected", label: "Marketing use detected" },
  { key: "analyticsUseDetected", label: "Analytics use detected" },
  { key: "partnerImplicationDetected", label: "Partner implication detected" },
  { key: "purposeExpansionDetected", label: "Purpose expansion detected" },
  { key: "noticeQuestionRaised", label: "Notice question raised" },
];
