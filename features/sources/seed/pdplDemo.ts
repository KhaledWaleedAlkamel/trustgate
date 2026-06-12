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
    "First manually verified PDPL source units for demo retrieval only.",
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
    unitKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    unitLabel: "Article 1",
    title: "Personal Data definition",
    text:
      'Personal Data: "Any data, regardless of its source or form, that may lead to identifying an individual specifically"',
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "personal data",
      "identify individual",
      "privacy",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
    unitLabel: "Article 1",
    title: "Processing definition",
    text:
      'Processing: "Any operation carried out on Personal Data by any means, whether manual or automated"',
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "processing",
      "personal data",
      "collecting",
      "using",
      "disclosing",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
    unitLabel: "Article 1",
    title: "Disclosure definition",
    text:
      'Disclosure: "Enabling any person - other than the Controller or the Processor, as the case may be - to access, collect or use personal data"',
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "disclosure",
      "personal data",
      "access",
      "collect",
      "use",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "PDPL_ARTICLE_1_SENSITIVE_DATA_DEFINITION",
    unitLabel: "Article 1",
    title: "Sensitive Data definition",
    text:
      'Sensitive Data: "Personal Data revealing racial or ethnic origin, or religious, intellectual or political belief"',
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "sensitive data",
      "personal data",
      "health data",
      "biometric data",
      "genetic data",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    unitLabel: "Article 1",
    title: "Collection, Data Subject, Controller, and Processor definitions",
    text: [
      'Collection: "The collection of Personal Data by Controller in accordance with the provisions of this Law"',
      'Data Subject: "The individual to whom the Personal Data relate"',
      'Controller: "Any Public Entity, natural person or private legal person that specifies the purpose and manner of Processing Personal Data"',
      'Processor: "Any Public Entity, natural person or private legal person that processes Personal Data for the benefit and on behalf of the Controller"',
    ].join("\n"),
    unitType: "DEFINITIONS",
    legalWeight: "BINDING",
    topicTags: [
      "definitions",
      "collection",
      "data subject",
      "controller",
      "processor",
      "personal data",
      "privacy policy",
      "transparency",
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
    unitKey: "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    unitLabel: "Article 10",
    title: "Collection source and purpose limitation",
    text:
      "The Controller may only collect Personal Data directly from the Data Subject and may only process Personal Data for the purposes for which they have been collected. However, the Controller may collect Personal Data from another source and may process Personal Data for other purposes in the situations stated in Article 10.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "collection",
      "direct collection",
      "personal data",
      "data subject",
      "processing",
      "purpose limitation",
      "purpose change",
      "other purposes",
      "another source",
      "public sources",
      "third-party partners",
      "future marketing",
      "analytics",
      "product improvement",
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
  {
    unitKey: "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    unitLabel: "Article 13",
    title: "Notice at collection",
    text:
      "When collecting Personal Data, the Controller shall inform the Data Subject of notice details including the purpose and legal basis of Collection, whether Collection is required or optional, the Controller identity, and other information stated in Article 13.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "notice at collection",
      "transparency",
      "personal data collection",
      "notice details",
      "data subject",
      "controller",
      "collection purpose",
      "legal basis",
      "required or optional",
      "privacy",
    ],
  },
  {
    unitKey: "PDPL_ARTICLE_15_DISCLOSURE",
    unitLabel: "Article 15",
    title: "Disclosure of personal data",
    text: [
      '"The Controller may not Disclose Personal Data except in the following situations"',
      '"Data Subject consents to the Disclosure in accordance with the provisions of the Law"',
      '"Personal Data has been collected from a publicly available source"',
      '"The Disclosure is necessary to achieve legitimate interests of the Controller"',
    ].join("\n"),
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "disclosure",
      "personal data",
      "sharing",
      "partner access",
      "third-party access",
      "selected partners",
      "publicly available source",
      "legitimate interests",
      "privacy",
    ],
  },
  {
    unitKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    unitLabel: "Article 19",
    title: "Security safeguards for personal data",
    text:
      '"The Controller shall implement all the necessary organizational, administrative and technical measures to protect Personal Data, including during the Transfer of Personal Data, in accordance with the provisions and controls set out in the Regulations."',
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "security safeguards",
      "personal data",
      "protect personal data",
      "organizational measures",
      "administrative measures",
      "technical measures",
      "transfer of personal data",
      "data protection",
      "safeguards",
      "privacy",
    ],
  },
  {
    unitKey: "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    unitLabel: "Article 20",
    title: "Personal data breach notification",
    text:
      "If Personal Data is leaked, damaged, or illegally accessed, the Controller shall notify the Competent Authority and the Data Subject as required by Article 20 and the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: [
      "breach notification",
      "personal data breach",
      "incident notification",
      "data leak",
      "personal data",
      "unauthorized access",
      "security incident",
      "affected users",
      "notify",
      "reporting",
      "privacy",
    ],
  },
];

export interface SeedDeps {
  sources: SourcesRepository;
}

const PDPL_DEPENDENCIES: Array<{
  fromKey: string;
  toKey: string;
  note: string;
}> = [
  {
    fromKey: "PDPL_ARTICLE_5_CONSENT",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 5 consent.",
  },
  {
    fromKey: "PDPL_ARTICLE_5_CONSENT",
    toKey: "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
    note: "Article 1 Processing definition provides required context for Article 5 consent.",
  },
  {
    fromKey: "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 10 collection and purpose limitation.",
  },
  {
    fromKey: "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    toKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    note:
      "Article 1 Controller, Processor, Data Subject, and Collection definitions provide required context for Article 10 collection and purpose limitation.",
  },
  {
    fromKey: "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
    toKey: "PDPL_ARTICLE_1_PROCESSING_DEFINITION",
    note: "Article 1 Processing definition provides required context for Article 10 purpose limitation.",
  },
  {
    fromKey: "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 12 transparency.",
  },
  {
    fromKey: "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    toKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    note:
      "Article 1 Collection, Data Subject, Controller, and Processor definitions provide required context for Article 12 transparency.",
  },
  {
    fromKey: "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 13 notice at collection.",
  },
  {
    fromKey: "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    toKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    note:
      "Article 1 Controller, Data Subject, and Collection definitions provide required context for Article 13 notice at collection.",
  },
  {
    fromKey: "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
    toKey: "PDPL_ARTICLE_12_PRIVACY_POLICY_TRANSPARENCY",
    note: "Article 12 privacy policy and transparency provides related notice context for Article 13 notice at collection.",
  },
  {
    fromKey: "PDPL_ARTICLE_15_DISCLOSURE",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 15 disclosure.",
  },
  {
    fromKey: "PDPL_ARTICLE_15_DISCLOSURE",
    toKey: "PDPL_ARTICLE_1_DISCLOSURE_DEFINITION",
    note: "Article 1 Disclosure definition provides required context for Article 15 disclosure.",
  },
  {
    fromKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 19 safeguards.",
  },
  {
    fromKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    toKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    note:
      "Article 1 Controller and Processor definitions provide required context for Article 19 safeguards.",
  },
  {
    fromKey: "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    toKey: "PDPL_ARTICLE_1_PERSONAL_DATA_DEFINITION",
    note: "Article 1 Personal Data definition provides required context for Article 20 breach notification.",
  },
  {
    fromKey: "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    toKey: "PDPL_ARTICLE_1_CONTROLLER_PROCESSOR_DEFINITIONS",
    note:
      "Article 1 Controller and Processor definitions provide required context for Article 20 breach notification.",
  },
  {
    fromKey: "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
    toKey: "PDPL_ARTICLE_19_SECURITY_SAFEGUARDS",
    note: "Article 19 safeguards provides related protection-measures context for Article 20 breach notification.",
  },
];

async function ensurePdplUnits(
  deps: SeedDeps,
  policySourceId: string,
): Promise<Map<string, string>> {
  const idByKey = new Map<string, string>();
  for (const u of PDPL_UNITS) {
    const existing = await deps.sources.findSourceUnitByKey(policySourceId, u.unitKey);
    if (existing) {
      idByKey.set(u.unitKey, existing.id);
      continue;
    }
    const created = await deps.sources.createSourceUnit({
      policySourceId,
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
  return idByKey;
}

async function ensurePdplDependencies(
  deps: SeedDeps,
  idByKey: Map<string, string>,
): Promise<void> {
  for (const dependency of PDPL_DEPENDENCIES) {
    const fromId = idByKey.get(dependency.fromKey);
    const toId = idByKey.get(dependency.toKey);
    if (!fromId || !toId) continue;
    const outgoing = await deps.sources.listOutgoingDependencies(fromId);
    const exists = outgoing.some(
      (d) => d.toUnitId === toId && d.relationType === "DEPENDS_ON",
    );
    if (exists) continue;
    await deps.sources.createSourceDependency({
      fromUnitId: fromId,
      toUnitId: toId,
      relationType: "DEPENDS_ON",
      note: dependency.note,
    });
  }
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
    const idByKey = await ensurePdplUnits(deps, existing.id);
    await ensurePdplDependencies(deps, idByKey);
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

  const idByKey = await ensurePdplUnits(deps, policySource.id);
  await ensurePdplDependencies(deps, idByKey);

  return {
    created: true,
    policySourceId: policySource.id,
    unitIdByKey: idByKey,
  };
}
