// Source Retrieval v2 — deterministic citation matching with dependency
// expansion. Read-only. Org-scoped. No AI, no embeddings, no network.
//
// Pipeline:
//   1. Seed by category. Look up the explicit category → unit-key map; fetch
//      those units inside the caller's organization. Drop anything not
//      APPROVED.
//   2. Score the seeds. Category match, review-mode boost, keyword overlap
//      against title + topicTags, legal-weight prior, with unitKey as the
//      tie-breaker.
//   3. Expand dependencies. DEFINES / DEPENDS_ON / CONTEXT_FOR → required
//      context. PENALTY_FOR / RELATED_TO / CROSS_REFERENCES / EXCEPTION_TO →
//      related. Only APPROVED targets in the same org are expanded.
//   4. Deduplicate. A unit that is primary cannot also be context; a unit
//      that is context cannot also be related. Primary > context > related.
//   5. Enrich. Attach the PolicySourceRecord for the citation surface.
//   6. In production, exclude DEMO/DRAFT source material based on PolicySource
//      profile metadata. Local/test/demo mode keeps those units retrievable for
//      internal demos.
//
// What this module does NOT do (and tests verify):
//   - Set finalDecision.
//   - Create PromptRun.
//   - Call any AI provider.
//   - Reach out over the network.

import type {
  PolicySourceRecord,
  SourceDependencyRecord,
  SourceUnitRecord,
} from "./repository";

// Same category → unit-key mapping used by the existing rule-based
// auto-attach pipeline. Centralising would be nice but is out of scope.
export const CATEGORY_TO_UNIT_KEYS: Record<string, string[]> = {
  MISLEADING_CLAIM: [
    "ECL_ARTICLE_10",
    "ECL_ARTICLE_11",
    "ECL_ARTICLE_12",
    "ECL_ARTICLE_18",
  ],
  PRIVACY_CONFIDENTIALITY: [
    "ECL_ARTICLE_5",
    "PDPL_ARTICLE_5_CONSENT",
    "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    "PDPL_ARTICLE_15_DISCLOSURE",
    "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
    "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
  ],
  // ECL articles stay the binding-law primaries. Internal-policy sections
  // (IPCP_*) are surfaced alongside them when the seeded internal policy
  // source is present in the caller's organization; org-scoped retrieval
  // means a tenant without IPCP simply sees ECL.
  COMMERCIAL: [
    "ECL_ARTICLE_13",
    "ECL_ARTICLE_14",
    "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    "IPCP_DELIVERY_PROMISES",
    "IPCP_INDEFINITE_SUPPORT",
    "IPCP_LIABILITY_RESPONSIBILITY",
    "IPCP_ESCALATION_REQUIREMENTS",
  ],
  LEGAL: [
    "IPCP_LIABILITY_RESPONSIBILITY",
    "IPCP_EXTERNAL_AUTHORIZATION",
    "IPCP_ESCALATION_REQUIREMENTS",
  ],
  REGULATORY_COMPLIANCE: [
    "NCA_ECC_SCOPE_APPLICABILITY",
    "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
    "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    "IPCP_EXTERNAL_AUTHORIZATION",
    "IPCP_ESCALATION_REQUIREMENTS",
  ],
};

// Per-review-mode category emphasis. If the finding's category is the one a
// mode emphasises, primaries that target that category receive a small boost.
const MODE_CATEGORY_BOOST: Record<string, string> = {
  PUBLIC_CLAIMS_REVIEW: "MISLEADING_CLAIM",
  PROPOSAL_CUSTOMER_MESSAGE_REVIEW: "COMMERCIAL",
  LEGAL_PRE_REVIEW: "LEGAL",
  AI_OUTPUT_SOURCE_REVIEW: "AI_HALLUCINATION",
};

const REQUIRED_CONTEXT_RELATIONS = new Set<string>([
  "DEFINES",
  "DEPENDS_ON",
  "CONTEXT_FOR",
]);

const RELATED_RELATIONS = new Set<string>([
  "PENALTY_FOR",
  "RELATED_TO",
  "CROSS_REFERENCES",
  "EXCEPTION_TO",
]);

const LEGAL_WEIGHT_PRIOR: Record<string, number> = {
  BINDING: 8,
  INTERPRETIVE: 5,
  INTERNAL_POLICY: 3,
  ILLUSTRATIVE: 1,
  CONTEXT_ONLY: 0,
};

const DEFAULT_LIMIT = 8;

export interface RetrievalEnvironment {
  NODE_ENV?: string;
}

export interface CitationReadRepository {
  listSourceUnitsByKeysInOrg(
    organizationId: string,
    unitKeys: string[],
  ): Promise<SourceUnitRecord[]>;
  findSourceUnitByIdInOrg(
    id: string,
    organizationId: string,
  ): Promise<SourceUnitRecord | null>;
  listOutgoingDependencies(fromUnitId: string): Promise<SourceDependencyRecord[]>;
  findPolicySourceById(id: string): Promise<PolicySourceRecord | null>;
}

export interface RetrievedUnit {
  unit: SourceUnitRecord;
  policySource: PolicySourceRecord;
}

export interface CitationRetrievalInput {
  organizationId: string;
  reviewMode: string;
  findingCategory: string;
  findingTitle: string;
  findingReason: string;
  matchedText: string;
  limit?: number;
}

export interface CitationBundle {
  primarySourceUnits: RetrievedUnit[];
  requiredContextUnits: RetrievedUnit[];
  relatedUnits: RetrievedUnit[];
  debug: {
    seedKeysFromCategory: string[];
    rankingScores: Array<{
      unitKey: string;
      score: number;
      breakdown: Record<string, number>;
    }>;
    expansionPath: Array<{
      fromUnitId: string;
      toUnitId: string;
      relation: string;
      group: "context" | "related";
    }>;
  };
}

function isApproved(u: SourceUnitRecord): boolean {
  return u.approvalStatus === "APPROVED";
}

function profileString(
  policySource: PolicySourceRecord,
  key: string,
): string | null {
  const profile = policySource.profile as Record<string, unknown> | null;
  const value = profile?.[key];
  return typeof value === "string" ? value : null;
}

export function isDemoDraftSource(policySource: PolicySourceRecord): boolean {
  const sourceType = profileString(policySource, "sourceType");
  const authorityLevel = profileString(policySource, "authorityLevel");
  const demoFlag = profileString(policySource, "demoStatus");
  const fields = [sourceType, authorityLevel, demoFlag]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.toUpperCase());
  return fields.some((v) => v.includes("DEMO") || v.includes("DRAFT"));
}

export function isSourceAllowedForRetrieval(
  policySource: PolicySourceRecord,
  environment: RetrievalEnvironment = process.env,
): boolean {
  if (environment.NODE_ENV !== "production") return true;
  return !isDemoDraftSource(policySource);
}

function extractKeywords(...sources: string[]): Set<string> {
  const out = new Set<string>();
  for (const s of sources) {
    if (!s) continue;
    const tokens = s.toLowerCase().match(/[a-z][a-z0-9]{3,}/g) ?? [];
    for (const t of tokens) out.add(t);
  }
  return out;
}

interface ScoreBreakdown {
  categoryMatch: number;
  modeBoost: number;
  keywordOverlap: number;
  legalWeight: number;
  unitKeyTieBreaker: number;
}

function scoreUnit(
  unit: SourceUnitRecord,
  input: CitationRetrievalInput,
  seedKeys: Set<string>,
): { total: number; breakdown: ScoreBreakdown } {
  const categoryMatch = seedKeys.has(unit.unitKey) ? 100 : 0;
  const emphasisCategory = MODE_CATEGORY_BOOST[input.reviewMode];
  const modeBoost =
    emphasisCategory && emphasisCategory === input.findingCategory ? 10 : 0;

  const titleAndTags = [unit.title, ...unit.topicTags].join(" ");
  const unitWords = extractKeywords(titleAndTags);
  const findingWords = extractKeywords(
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  );
  let overlap = 0;
  for (const w of findingWords) if (unitWords.has(w)) overlap += 5;

  const legalWeight = LEGAL_WEIGHT_PRIOR[unit.legalWeight] ?? 0;

  // unitKey tie-breaker: smaller key wins, capped so it never dominates.
  // Negative contribution scaled by 1/length.
  const unitKeyTieBreaker = -(unit.unitKey.charCodeAt(0) || 0) / 1000;

  const breakdown: ScoreBreakdown = {
    categoryMatch,
    modeBoost,
    keywordOverlap: overlap,
    legalWeight,
    unitKeyTieBreaker,
  };
  const total =
    categoryMatch + modeBoost + overlap + legalWeight + unitKeyTieBreaker;
  return { total, breakdown };
}

function isPartnerDisclosureFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasDisclosureVerb = /\b(share|sharing|disclose|disclosure|access|use|partner|third[-\s]?part)/.test(
    text,
  );
  const hasPersonalData = /\b(personal data|customer data|customer personal data|this information)\b/.test(
    text,
  );
  return input.findingCategory === "PRIVACY_CONFIDENTIALITY" && hasDisclosureVerb && hasPersonalData;
}

function isPurposeLimitationFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasPersonalData = /\b(personal data|customer data|customer personal data|customer information)\b/.test(
    text,
  );
  const hasPurposeChange = /\b(collected for|purpose limitation|purpose change|other purposes?|different purposes?|future marketing|analytics|partner recommendations?|product improvement)\b/.test(
    text,
  );
  const hasCollectionSource = /\b(from public sources?|another source|third[-\s]?party partners?|publicly available sources?)\b/.test(
    text,
  );
  return (
    input.findingCategory === "PRIVACY_CONFIDENTIALITY" &&
    hasPersonalData &&
    (hasPurposeChange || hasCollectionSource)
  );
}

function isPrivacyPolicyTransparencyFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasPersonalDataOrCollection = /\b(personal data|customer data|customer personal data|customer information|collection|collecting)\b/.test(
    text,
  );
  const hasPrivacyPolicy = /\b(privacy policy|policy available|available before collecting)\b/.test(
    text,
  );
  return input.findingCategory === "PRIVACY_CONFIDENTIALITY" && hasPersonalDataOrCollection && hasPrivacyPolicy;
}

function isNoticeAtCollectionFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasPersonalData = /\b(personal data|customer data|customer personal data|customer information|health data|location data|sensitive data)\b/.test(
    text,
  );
  const hasCollection = /\b(collect|collecting|collection|gather)\b/.test(text);
  const hasNotice = /\b(notice at collection|collection notice|notice details|notice may be incomplete|transparency details)\b/.test(
    text,
  );
  return input.findingCategory === "PRIVACY_CONFIDENTIALITY" && hasPersonalData && hasCollection && hasNotice;
}

function isBreachNotificationFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasIncident = /\b(breach|leak(?:ed)?|data leak|expos(?:ed|ure)|compromis(?:ed|e)|accessed without authorization|unauthorized access|data incident|security incident|illegally accessed)\b/.test(
    text,
  );
  const hasNotification = /\b(notify|notification|report(?:ing)?|affected users?|delayed|delay|if necessary|material|internal review|discretionary)\b/.test(
    text,
  );
  const hasPersonalDataContext = /\b(personal data|customer data|customer personal data|user names?|phone numbers?|location data|health data|children|minor|credentials?|ids?|financial data|database)\b/.test(
    text,
  );
  return (
    input.findingCategory === "PRIVACY_CONFIDENTIALITY" &&
    hasIncident &&
    (hasNotification || hasPersonalDataContext)
  );
}

function isPersonalDataSafeguardsFinding(input: CitationRetrievalInput): boolean {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();
  const hasPersonalData = /\b(personal data|customer data|customer personal data|customer information)\b/.test(
    text,
  );
  const hasSafeguards = /\b(safeguards?|protect(?:ed|ion)?|organizational|administrative|technical measures?|security measures?|storage|transfer)\b/.test(
    text,
  );
  return input.findingCategory === "PRIVACY_CONFIDENTIALITY" && hasPersonalData && hasSafeguards;
}

// Signal-based primary pruning for PRIVACY_CONFIDENTIALITY findings.
//
// Why: the privacy seed map carries 11 keys (PDPL Articles 5/10/12/13/15/19/20,
// ECL Article 5, NCA ECC 2.2/2.7/4.1). When none of the collapse-to-single
// locks above fire on a privacy finding, the top-DEFAULT_LIMIT scored list
// survives, which can drag in disclosure / safeguards / cybersecurity /
// consent / e-commerce units that the matched text gives no support for.
// This pass keeps a unit only when its required signal is present in the
// combined finding text. The category seed map, ranking, locks, NCA ECC
// override, and dependency expansion are all unchanged.
//
// Universal anchors: PDPL Articles 12 (privacy policy transparency) and 13
// (notice at collection) are not gated — they are the natural anchors for
// privacy collection rules even when the matched span is brief.
//
// Defensive floor: if pruning would empty primaryUnits, the original list is
// returned unchanged. The pruner is allowed to narrow the surface but never
// to leave a privacy finding source-less.
const PRIVACY_PRIMARY_SIGNAL_REGEX: Record<string, RegExp> = {
  PDPL_ARTICLE_5_CONSENT:
    /\b(?:consent|opt[-\s]?in|opt[-\s]?out|withdraw(?:al)?|authoriz(?:e|ed|ation))\b/,
  PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION:
    /\b(?:purpose|future|other purposes?|different purposes?|new purposes?|additional purposes?|marketing|analytics|recommendations?|product improvement|repurpose|collected for)\b/,
  PDPL_ARTICLE_15_DISCLOSURE:
    /\b(?:share|sharing|shared|disclos(?:e|ed|ure)|provide to|transferred to|partners?|third[-\s]?part(?:y|ies)|vendors?)\b/,
  PDPL_ARTICLE_19_SECURITY_SAFEGUARDS:
    /\b(?:safeguards?|protect(?:ion|ed)?|encrypt(?:ion|ed)?|security measures?|access controls?|technical measures?|organizational|administrative|monitoring|storage|transfer)\b/,
  PDPL_ARTICLE_20_BREACH_NOTIFICATION:
    /\b(?:breach|leak(?:ed)?|expos(?:e|ed|ure)|incident|compromis(?:e|ed))\b/,
  NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT:
    /\b(?:identity|access|privileged|authentication|access reviews?)\b/,
  NCA_ECC_2_7_DATA_INFORMATION_PROTECTION:
    /\b(?:data protection|information protection|confidential information|classif(?:y|ication)|cybersecurity requirements|security requirements)\b/,
  NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY:
    /\b(?:third[-\s]?part(?:y|ies)|vendors?|external part|service providers?|partners?)\b/,
  ECL_ARTICLE_5:
    /\b(?:consumer|e[-\s]?commerce|electronic commerce|online (?:store|merchant)|merchant)\b/,
};

function prunePrivacyPrimariesBySignal(
  primaryUnits: SourceUnitRecord[],
  input: CitationRetrievalInput,
): SourceUnitRecord[] {
  if (input.findingCategory !== "PRIVACY_CONFIDENTIALITY") return primaryUnits;
  if (primaryUnits.length <= 1) return primaryUnits;

  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ]
    .join(" ")
    .toLowerCase();

  const kept = primaryUnits.filter((unit) => {
    const requiredSignal = PRIVACY_PRIMARY_SIGNAL_REGEX[unit.unitKey];
    if (!requiredSignal) return true; // unmapped keys (Article 12, 13) are universal anchors
    return requiredSignal.test(text);
  });

  return kept.length > 0 ? kept : primaryUnits;
}

function preferredNcaEccUnitKey(
  input: CitationRetrievalInput,
): string | null {
  const text = [
    input.findingTitle,
    input.findingReason,
    input.matchedText,
  ].join(" ").toLowerCase();

  if (/\b(third[-\s]?party|vendor|vendors|external part|service provider|partners?|secure removal|end of service)\b/.test(text)) {
    return "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY";
  }
  if (/\b(incident and threat|incident response|threat management|security events?|cybersecurity incidents?|incident reporting|reporting controls?|soc monitoring|handled informally|reviewed manually|manual(?:ly)? once a month)\b/.test(text) ||
    /\b(?:monitoring|detection|escalation|delayed)\b[^.!?\n]{0,120}\b(?:incident|threat|security events?|reporting)\b/.test(text) ||
    /\b(?:incident|threat|security events?|reporting)\b[^.!?\n]{0,120}\b(?:monitoring|detection|escalation|delayed)\b/.test(text)) {
    return "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT";
  }
  if (/\b(data protection|information protection|customer information|customer data|confidential information|classif(?:y|ication)|protect(?:ed|ion)?|security requirements|cybersecurity requirements)\b/.test(text)) {
    return "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION";
  }
  if (/\b(identity|access|privileged|least privilege|authentication|access reviews?)\b/.test(text)) {
    return "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT";
  }
  if (/\b(scope|applicability|applicable|government agencies|cni|critical national infrastructures?|best[-\s]?practice|cybersecurity controls?)\b/.test(text)) {
    return "NCA_ECC_SCOPE_APPLICABILITY";
  }

  return null;
}

async function enrich(
  units: SourceUnitRecord[],
  repo: CitationReadRepository,
): Promise<RetrievedUnit[]> {
  const out: RetrievedUnit[] = [];
  const cache = new Map<string, PolicySourceRecord>();
  for (const u of units) {
    let ps = cache.get(u.policySourceId);
    if (!ps) {
      const fetched = await repo.findPolicySourceById(u.policySourceId);
      if (!fetched) continue;
      ps = fetched;
      cache.set(u.policySourceId, ps);
    }
    out.push({ unit: u, policySource: ps });
  }
  return out;
}

export interface CitationRetrievalServiceDeps {
  repo: CitationReadRepository;
  environment?: RetrievalEnvironment;
}

export function makeCitationRetrievalService(
  deps: CitationRetrievalServiceDeps,
) {
  const { repo } = deps;
  const environment = deps.environment ?? process.env;

  async function filterAllowedUnits(
    units: SourceUnitRecord[],
  ): Promise<SourceUnitRecord[]> {
    const out: SourceUnitRecord[] = [];
    const cache = new Map<string, PolicySourceRecord | null>();
    for (const unit of units) {
      let policySource = cache.get(unit.policySourceId);
      if (policySource === undefined) {
        policySource = await repo.findPolicySourceById(unit.policySourceId);
        cache.set(unit.policySourceId, policySource);
      }
      if (!policySource) continue;
      if (!isSourceAllowedForRetrieval(policySource, environment)) continue;
      out.push(unit);
    }
    return out;
  }

  return {
    async retrieveCitationsForFinding(
      input: CitationRetrievalInput,
    ): Promise<CitationBundle> {
      const limit = input.limit ?? DEFAULT_LIMIT;
      const seedKeyList = CATEGORY_TO_UNIT_KEYS[input.findingCategory] ?? [];
      const seedKeys = new Set(seedKeyList);

      const candidates = await filterAllowedUnits(
        (
          await repo.listSourceUnitsByKeysInOrg(input.organizationId, seedKeyList)
        ).filter(isApproved),
      );

      // Rank.
      const scored = candidates.map((u) => {
        const { total, breakdown } = scoreUnit(u, input, seedKeys);
        return { unit: u, total, breakdown };
      });
      scored.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.unit.unitKey.localeCompare(b.unit.unitKey);
      });

      let primaryUnits = scored.slice(0, limit).map((s) => s.unit);
      const isBreachNotification = isBreachNotificationFinding(input);
      const isPrivacyPolicyTransparency = isPrivacyPolicyTransparencyFinding(input);
      const isPurposeLimitation = isPurposeLimitationFinding(input);
      const isNoticeAtCollection = isNoticeAtCollectionFinding(input);
      const isPartnerDisclosure = isPartnerDisclosureFinding(input);
      if (isBreachNotification) {
        const article20 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
        );
        if (article20) primaryUnits = [article20];
      }
      if (!isBreachNotification && isPrivacyPolicyTransparency) {
        const article12 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
        );
        if (article12) primaryUnits = [article12];
      }
      if (!isBreachNotification && !isPrivacyPolicyTransparency && isPurposeLimitation) {
        const article10 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
        );
        if (article10) primaryUnits = [article10];
      }
      if (
        !isBreachNotification &&
        !isPrivacyPolicyTransparency &&
        !isPurposeLimitation &&
        isNoticeAtCollection
      ) {
        const article13 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
        );
        if (article13) primaryUnits = [article13];
      }
      if (!isBreachNotification && !isPrivacyPolicyTransparency && !isPurposeLimitation && !isNoticeAtCollection && isPartnerDisclosure) {
        const article15 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_15_DISCLOSURE",
        );
        if (article15) primaryUnits = [article15];
      }
      if (
        !isBreachNotification &&
        !isPrivacyPolicyTransparency &&
        !isPurposeLimitation &&
        !isNoticeAtCollection &&
        !isPartnerDisclosure &&
        isPersonalDataSafeguardsFinding(input)
      ) {
        const article19 = primaryUnits.find(
          (u) => u.unitKey === "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
        );
        if (article19) primaryUnits = [article19];
      }
      const preferredNcaEccKey = preferredNcaEccUnitKey(input);
      if (preferredNcaEccKey) {
        const preferred = primaryUnits.find(
          (u) => u.unitKey === preferredNcaEccKey,
        );
        if (preferred) primaryUnits = [preferred];
      }

      // Signal-based pruning. Narrows the survivors of the seed-by-category
      // ranker when no collapse-to-single lock has fired. Scoped to
      // PRIVACY_CONFIDENTIALITY; other categories pass through untouched.
      primaryUnits = prunePrivacyPrimariesBySignal(primaryUnits, input);

      // Expand dependencies. Bookkeeping kept linear; only same-org +
      // APPROVED targets are followed.
      const contextById = new Map<string, SourceUnitRecord>();
      const relatedById = new Map<string, SourceUnitRecord>();
      const primaryIds = new Set(primaryUnits.map((u) => u.id));
      const expansionPath: CitationBundle["debug"]["expansionPath"] = [];

      for (const seed of primaryUnits) {
        const outgoing = await repo.listOutgoingDependencies(seed.id);
        for (const d of outgoing) {
          const group: "context" | "related" = REQUIRED_CONTEXT_RELATIONS.has(
            d.relationType,
          )
            ? "context"
            : RELATED_RELATIONS.has(d.relationType)
              ? "related"
              : "context"; // unknown relations: be conservative
          // Skip if already in primary or in the higher-precedence group.
          if (primaryIds.has(d.toUnitId)) continue;
          if (group === "related" && contextById.has(d.toUnitId)) continue;
          if (group === "context" && relatedById.has(d.toUnitId)) {
            // Promote from related → context.
            relatedById.delete(d.toUnitId);
          }
          const target = await repo.findSourceUnitByIdInOrg(
            d.toUnitId,
            input.organizationId,
          );
          if (!target || !isApproved(target)) continue;
          const [allowedTarget] = await filterAllowedUnits([target]);
          if (!allowedTarget) continue;
          if (group === "context") contextById.set(target.id, target);
          else if (!contextById.has(target.id))
            relatedById.set(target.id, target);
          expansionPath.push({
            fromUnitId: seed.id,
            toUnitId: target.id,
            relation: d.relationType,
            group,
          });
        }
      }

      const [primarySourceUnits, requiredContextUnits, relatedUnits] =
        await Promise.all([
          enrich(primaryUnits, repo),
          enrich(Array.from(contextById.values()), repo),
          enrich(Array.from(relatedById.values()), repo),
        ]);

      return {
        primarySourceUnits,
        requiredContextUnits,
        relatedUnits,
        debug: {
          seedKeysFromCategory: seedKeyList,
          rankingScores: scored.map((s) => ({
            unitKey: s.unit.unitKey,
            score: s.total,
            breakdown: {
              categoryMatch: s.breakdown.categoryMatch,
              modeBoost: s.breakdown.modeBoost,
              keywordOverlap: s.breakdown.keywordOverlap,
              legalWeight: s.breakdown.legalWeight,
              unitKeyTieBreaker: s.breakdown.unitKeyTieBreaker,
            },
          })),
          expansionPath,
        },
      };
    },
  };
}

export type CitationRetrievalService = ReturnType<
  typeof makeCitationRetrievalService
>;
