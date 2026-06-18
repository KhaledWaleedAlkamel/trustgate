// Deterministic half of the hybrid: maps a rule finding's RiskCategory to the
// controlled topic tags that are relevant to it. The semantic engine uses these
// as a SOFT boost (design §6 step 3: "+ small category boost if findingCategory
// matches a unit's tag") so a known category (e.g. MISLEADING_CLAIM) nudges its
// articles (ECL Art 11, tagged "misleading-claims") up the cosine ranking —
// without the rigid collapse-locks of v1.
//
// Keyed on topic tags, NOT unit keys, so it pivots across documents and stays
// valid as the corpus grows (topics are the shared controlled vocabulary —
// lib/sources/topics.ts). A finding with no/unknown category contributes no
// boost, so open-ended and Arabic queries stay purely semantic.

export const CATEGORY_TO_TOPICS: Record<string, string[]> = {
  MISLEADING_CLAIM: [
    "misleading-claims",
    "advertising",
    "direct-marketing",
    "consumer-protection",
    "pricing-transparency",
    "contract-terms",
    // AI-generated deceptive content is a misleading-claim concern (SDAIA GenAI
    // Guidelines): deepfakes, hallucinated claims, undisclosed AI generation.
    "ai-misinformation",
    "deepfakes",
    "ai-transparency",
  ],
  PRIVACY_CONFIDENTIALITY: [
    "consent",
    "consent-exceptions",
    "legitimate-interest",
    "disclosure",
    "disclosure-restrictions",
    "collection-purpose-limitation",
    "data-minimization",
    "anonymization",
    "pseudonymisation",
    "transparency-notice",
    "privacy-policy",
    "automated-decision-making",
    "security-safeguards",
    "breach-notification",
    "cross-border-transfer",
    "data-subject-rights",
    "confidentiality-duty",
    "retention",
    "records-of-processing",
    "health-data",
    "credit-data",
    // marketing-consent is a privacy matter (PDPL Implementing Reg. Art 28/29)
    "advertising",
    "direct-marketing",
    "opt-out",
  ],
  REGULATORY_COMPLIANCE: [
    "cybersecurity-compliance",
    "cybersecurity-governance",
    "cybersecurity-strategy",
    "cybersecurity-roles",
    "risk-management",
    "incident-management",
    "access-management",
    "third-party-cybersecurity",
    "network-security",
    "systems-protection",
    "monitoring",
    "enforcement",
    "penalties",
    "supervision",
  ],
  COMMERCIAL: [
    "delivery-terms",
    "refund-return",
    "warranty",
    "contract-terms",
    "pricing-transparency",
    "consumer-protection",
    "e-invoice",
    "merchant-registration",
  ],
};

// Topics to soft-boost for a finding category. Empty for unknown/absent
// categories, which leaves retrieval purely semantic.
export function boostTopicsForCategory(category?: string | null): string[] {
  if (!category) return [];
  return CATEGORY_TO_TOPICS[category] ?? [];
}
