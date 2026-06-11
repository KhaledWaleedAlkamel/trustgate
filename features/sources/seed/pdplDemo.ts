// Saudi PDPL demo source units.
//
// This seed uses the locally verified English PDF for demo retrieval only:
// source_documents/external/ksa/pdpl/Personal Data English V2-23April2023- Reviewed.pdf
//
// Verification status: verified for demo. Pilot approval is pending.
// Arabic governing text verification is pending. SourceUnit approvalStatus
// means retrieval / citation eligibility only; it is not legal advice,
// legal approval, compliance certification, or permission to use reviewed text.

import type { DocumentProfile, LegalWeight, UnitType } from "../types";
import type { SourcesRepository } from "../repository";

export const PDPL_SOURCE_KEY = "sa-pdpl";
export const PDPL_NAME = "Personal Data Protection Law";
export const PDPL_SOURCE_URL =
  "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf";
export const PDPL_FILE_HASH =
  "f832f3024543ddf3efdbabbae14d6b302d07fcde8e3e9bb2ef7abbeb84b0790c";

export const PDPL_PROFILE: DocumentProfile = {
  sourceType: "EXTERNAL_REGULATION",
  authorityLevel: "OFFICIAL_KSA_REGULATION",
  structureType: "ARTICLE_BASED",
  defaultUnitType: "ARTICLE",
  hasChapters: false,
  hasDefinitions: true,
  hasExamples: false,
  dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
  citationStyle: "ARTICLE_AND_TITLE",
  governingTextNote:
    "English PDF verified for demo. Arabic governing text verification pending.",
  profileNotes: [
    "First three manually verified PDPL source units for demo retrieval only.",
    "Official English PDF V2 — 23 April 2023 — Reviewed.",
    `SHA-256: ${PDPL_FILE_HASH}.`,
    "Pilot approver pending.",
    "Source approval = retrieval/citation eligibility only.",
  ].join(" "),
  verificationStatus: "verified for demo",
  fileHash: PDPL_FILE_HASH,
  language: "English",
  localFileName: "Personal Data English V2-23April2023- Reviewed.pdf",
  localStoragePath: "source_documents/external/ksa/pdpl/",
  downloadDate: "2026-06-11",
  verifiedBy: "Khaled Al-kamel",
  pilotApprover: "pending",
};

interface PdplUnitSeed {
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  unitType: UnitType;
  legalWeight: LegalWeight;
  topicTags: string[];
  isGlobalContext?: boolean;
}

export const PDPL_UNITS: PdplUnitSeed[] = [
  {
    unitKey: "PDPL_ARTICLE_1_DEFINITIONS",
    unitLabel: "Article 1",
    title: "Definitions",
    text: [
      'Personal Data: "Any data, regardless of its source or form, that may lead to identifying an individual specifically"',
      'Processing: "Any operation carried out on Personal Data by any means, whether manual or automated"',
      'Disclosure: "Enabling any person - other than the Controller or the Processor, as the case may be - to access, collect or use personal data"',
    ].join("\n"),
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "personal data",
      "processing",
      "disclosure",
      "controller",
      "processor",
      "data subject",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "PDPL_ARTICLE_5_CONSENT",
    unitLabel: "Article 5",
    title: "Consent for personal data processing",
    text: [
      '"neither Personal Data may be processed nor the purpose of Personal Data Processing may be changed without the consent of the Data Subject"',
      '"Data Subject may withdraw the consent mentioned in Paragraph (1) of this Article at any time"',
    ].join("\n"),
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "consent",
      "personal data",
      "processing",
      "purpose change",
      "withdraw consent",
      "privacy",
    ],
  },
  {
    unitKey: "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    unitLabel: "Article 12",
    title: "Privacy policy and transparency",
    text: [
      '"The Controller shall use a privacy policy and make it available to Data Subjects for their information prior to collecting their Personal Data"',
      '"The policy shall specify the purpose of Collection"',
    ].join("\n"),
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "privacy policy",
      "transparency",
      "collection",
      "personal data",
      "data subject rights",
      "notice",
    ],
  },
];

export interface SeedDeps {
  sources: SourcesRepository;
}

export async function seedPdplDemoSourceUnits(
  deps: SeedDeps,
  organizationId: string,
): Promise<{
  created: boolean;
  policySourceId: string | null;
  unitIdByKey: Map<string, string>;
}> {
  const existing = await deps.sources.findPolicySourceByKeyInOrg(
    organizationId,
    PDPL_SOURCE_KEY,
  );
  if (existing) {
    const idByKey = new Map<string, string>();
    for (const u of PDPL_UNITS) {
      const found = await deps.sources.findSourceUnitByKey(existing.id, u.unitKey);
      if (found) idByKey.set(u.unitKey, found.id);
    }
    return {
      created: false,
      policySourceId: existing.id,
      unitIdByKey: idByKey,
    };
  }

  const policySource = await deps.sources.createPolicySource({
    organizationId,
    sourceKey: PDPL_SOURCE_KEY,
    name: PDPL_NAME,
    jurisdiction: "SA",
    publisher: "Saudi Data & AI Authority (SDAIA)",
    version: "V2 — 23 April 2023 — Reviewed",
    sourceUrl: PDPL_SOURCE_URL,
    profile: PDPL_PROFILE,
  });

  const idByKey = new Map<string, string>();
  for (const u of PDPL_UNITS) {
    const created = await deps.sources.createSourceUnit({
      policySourceId: policySource.id,
      unitKey: u.unitKey,
      unitLabel: u.unitLabel,
      title: u.title,
      text: u.text,
      unitType: u.unitType,
      legalWeight: u.legalWeight,
      topicTags: u.topicTags,
      isGlobalContext: u.isGlobalContext ?? false,
      approvalStatus: "APPROVED",
    });
    idByKey.set(u.unitKey, created.id);
  }

  const definitionsId = idByKey.get("PDPL_ARTICLE_1_DEFINITIONS");
  for (const fromKey of [
    "PDPL_ARTICLE_5_CONSENT",
    "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
  ]) {
    const fromId = idByKey.get(fromKey);
    if (!fromId || !definitionsId) continue;
    await deps.sources.createSourceDependency({
      fromUnitId: fromId,
      toUnitId: definitionsId,
      relationType: "DEPENDS_ON",
      note: "Article 1 definitions provide required context for this PDPL source unit.",
    });
  }

  return {
    created: true,
    policySourceId: policySource.id,
    unitIdByKey: idByKey,
  };
}
