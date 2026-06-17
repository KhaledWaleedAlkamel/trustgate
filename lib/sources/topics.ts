// Controlled topic vocabulary for source units.
//
// Topics are a shared, cross-document index layered over the per-article atom.
// Retrieval and ingestion both validate tags against this list so that a topic
// means the same thing across every document. Grow the list deliberately as new
// documents are ingested; do not let ingestion invent ad-hoc tags.
//
// Decision: a constant list (not a DB table) until topics need metadata
// (description, owner). See docs/BUILD_PLAN.md decision #2.

export const TOPICS = [
  // foundations
  "definitions",
  "scope",
  "confidentiality-duty",
  // lawful basis
  "consent",
  "consent-exceptions",
  "research-statistics",
  // data-subject rights
  "data-subject-rights",
  "access-rights",
  "compensation",
  // collection & quality
  "collection-purpose-limitation",
  "data-minimization",
  "data-accuracy",
  // transparency
  "transparency-notice",
  "privacy-policy",
  // disclosure & sharing
  "disclosure",
  "disclosure-restrictions",
  "official-documents",
  "cross-border-transfer",
  // retention
  "retention",
  "destruction",
  "records-of-processing",
  // security
  "security-safeguards",
  "breach-notification",
  // accountability
  "impact-assessment",
  "processor-obligations",
  "supervision",
  // special categories
  "health-data",
  "credit-data",
  // marketing
  "advertising",
  "direct-marketing",
  "opt-out",
  // enforcement
  "penalties",
  "enforcement",
  // ── cybersecurity (NCA ECC) ──────────────────────────────────────────
  "cybersecurity-governance",
  "cybersecurity-strategy",
  "cybersecurity-compliance",
  "cybersecurity-roles",
  "risk-management",
  "secure-development",
  "human-resources-security",
  "awareness-training",
  "asset-management",
  "access-management",
  "systems-protection",
  "email-security",
  "network-security",
  "mobile-security",
  "cryptography",
  "encryption",
  "backup-recovery",
  "vulnerability-management",
  "penetration-testing",
  "event-logging",
  "monitoring",
  "incident-management",
  "physical-security",
  "web-application-security",
  "business-continuity",
  "third-party-cybersecurity",
  "cloud-security",
  // ── e-commerce / consumer (Saudi E-Commerce Law) ─────────────────────
  "consumer-protection",
  "misleading-claims",
  "pricing-transparency",
  "delivery-terms",
  "refund-return",
  "warranty",
  "contract-terms",
  "merchant-registration",
  "e-invoice",
] as const;

export type Topic = (typeof TOPICS)[number];

const TOPIC_SET: ReadonlySet<string> = new Set(TOPICS);

export function isTopic(value: string): value is Topic {
  return TOPIC_SET.has(value);
}
