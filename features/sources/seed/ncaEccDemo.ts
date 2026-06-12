// NCA ECC selective demo source units.
//
// This seed uses the verified English NCA ECC 2-2024 metadata recorded in
// docs/source_profiles/NCA_ECC_SOURCE_ACQUISITION_CHECKLIST.md.
//
// Verification status: verified for demo. Pilot approval is pending. Arabic
// governing text verification is pending. SourceUnit approvalStatus means
// retrieval / citation eligibility only; it is not legal advice, cybersecurity
// approval, compliance certification, or permission to use reviewed text.

import type { DocumentProfile, LegalWeight, UnitType } from "../types";
import type { SourcesRepository } from "../repository";

export const NCA_ECC_SOURCE_KEY = "ksa-nca-ecc-2-2024";
export const NCA_ECC_NAME = "Essential Cybersecurity Controls (ECC - 2: 2024)";
export const NCA_ECC_SOURCE_URL =
  "https://cdn.nca.gov.sa/api/files/public/upload/86e09090-44e4-481f-bc28-355673607654_ECC--2024-EN.pdf";
export const NCA_ECC_FILE_HASH =
  "146505199e5374d99302fc3d7e1fdc73b6e2f3292fefd535d5dd891294a81db1";
export const NCA_ECC_LOCAL_PATH =
  "source_documents/external/ksa/nca-ecc/ECC--2024-EN.pdf";

export const NCA_ECC_PROFILE: DocumentProfile = {
  sourceType: "EXTERNAL_CONTROL_FRAMEWORK",
  authorityLevel: "OFFICIAL_KSA_CONTROL_FRAMEWORK",
  structureType: "CONTROL_BASED",
  defaultUnitType: "CONTROL",
  hasChapters: true,
  hasDefinitions: false,
  hasExamples: false,
  dependencyStrategy: "CONTROL_HIERARCHY_WITH_PARENT_CONTEXT",
  citationStyle: "CONTROL_REFERENCE",
  governingTextNote:
    "English document verified for demo planning. Arabic version is binding for meaning/interpretation; Arabic verification remains pending.",
  profileNotes: [
    "Selective NCA ECC source units for demo/internal retrieval only.",
    "Document classification: Public. TLP: White.",
    "Structure recorded as 4 domains, 28 subdomains, 108 main controls, and 92 subcontrols.",
    `SHA-256: ${NCA_ECC_FILE_HASH}.`,
    "Pilot approver pending.",
    "Source approval = retrieval/citation eligibility only.",
  ].join(" "),
  verificationStatus: "verified for demo",
  fileHash: NCA_ECC_FILE_HASH,
  language: "English",
  localFileName: "ECC--2024-EN.pdf",
  localStoragePath: NCA_ECC_LOCAL_PATH,
  downloadDate: "2026-06-11",
  verifiedBy: "Khaled Al-kamel",
  pilotApprover: "pending",
};

interface NcaEccUnitSeed {
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  unitType: UnitType;
  legalWeight: LegalWeight;
  topicTags: string[];
  isGlobalContext?: boolean;
}

export const NCA_ECC_UNITS: NcaEccUnitSeed[] = [
  {
    unitKey: "NCA_ECC_SCOPE_APPLICABILITY",
    unitLabel: "Scope",
    title: "Scope and applicability",
    text: [
      "Applicable to KSA government agencies and their affiliated companies/entities.",
      "Applicable to private sector entities owning, operating, or hosting Critical National Infrastructures.",
      "Other KSA entities are encouraged to leverage the controls as best-practice cybersecurity guidance.",
    ].join("\n"),
    unitType: "CROSS_LAW_CONTEXT",
    legalWeight: "INTERPRETIVE",
    topicTags: [
      "scope",
      "applicability",
      "ksa",
      "cybersecurity controls",
      "government agencies",
      "critical national infrastructures",
      "cni",
      "best practice",
    ],
    isGlobalContext: true,
  },
  {
    unitKey: "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    unitLabel: "Control 2.2",
    title: "Identity and access management",
    text: [
      "Identity and access management control area for user access, privileged access, least privilege, authentication, and periodic access review.",
      "Use with ECC scope/applicability context; Arabic governing text verification remains pending.",
    ].join("\n"),
    unitType: "CONTROL",
    legalWeight: "INTERPRETIVE",
    topicTags: [
      "identity",
      "access",
      "access management",
      "privileged access",
      "least privilege",
      "authentication",
      "access review",
      "periodic access reviews",
      "cybersecurity",
    ],
  },
  {
    unitKey: "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
    unitLabel: "Control 2.7",
    title: "Data and information protection",
    text: [
      "Data and information protection control area for classifying and protecting information according to cybersecurity requirements.",
      "Use with ECC scope/applicability context; Arabic governing text verification remains pending.",
    ].join("\n"),
    unitType: "CONTROL",
    legalWeight: "INTERPRETIVE",
    topicTags: [
      "data protection",
      "information protection",
      "customer information",
      "customer data",
      "confidential information",
      "classify",
      "classification",
      "security requirements",
      "cybersecurity",
    ],
  },
  {
    unitKey: "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    unitLabel: "Control 2.13",
    title: "Incident and threat management",
    text: [
      "Incident and threat management control area for monitoring, detecting, responding to, escalating, and reporting cybersecurity incidents and threats.",
      "Use with ECC scope/applicability context; Arabic governing text verification remains pending.",
    ].join("\n"),
    unitType: "CONTROL",
    legalWeight: "INTERPRETIVE",
    topicTags: [
      "incident_response",
      "threat_management",
      "security_incident",
      "breach_response",
      "monitoring",
      "escalation",
      "reporting",
      "incident response",
      "threat management",
      "security incident",
      "security events",
      "incident reporting",
      "detection",
      "soc monitoring",
      "cybersecurity",
    ],
  },
  {
    unitKey: "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    unitLabel: "Control 4.1",
    title: "Third-party cybersecurity",
    text: [
      "Third-party cybersecurity control area for external parties, vendors, service providers, cybersecurity requirements, and secure data removal at end of service.",
      "Use with ECC scope/applicability context; Arabic governing text verification remains pending.",
    ].join("\n"),
    unitType: "CONTROL",
    legalWeight: "INTERPRETIVE",
    topicTags: [
      "third-party",
      "third party",
      "vendor",
      "vendors",
      "external party",
      "service provider",
      "partners",
      "cybersecurity requirements",
      "secure removal",
      "data removal",
      "end of service",
    ],
  },
];

export interface SeedDeps {
  sources: SourcesRepository;
}

const NCA_ECC_DEPENDENCIES: Array<{
  fromKey: string;
  toKey: string;
  note: string;
}> = [
  {
    fromKey: "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
    toKey: "NCA_ECC_SCOPE_APPLICABILITY",
    note: "ECC scope/applicability provides required context for identity and access management.",
  },
  {
    fromKey: "NCA_ECC_2_7_DATA_INFORMATION_PROTECTION",
    toKey: "NCA_ECC_SCOPE_APPLICABILITY",
    note: "ECC scope/applicability provides required context for data and information protection.",
  },
  {
    fromKey: "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
    toKey: "NCA_ECC_SCOPE_APPLICABILITY",
    note: "ECC scope/applicability provides required context for incident and threat management.",
  },
  {
    fromKey: "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    toKey: "NCA_ECC_SCOPE_APPLICABILITY",
    note: "ECC scope/applicability provides required context for third-party cybersecurity.",
  },
];

async function ensureNcaEccUnits(
  deps: SeedDeps,
  policySourceId: string,
): Promise<Map<string, string>> {
  const idByKey = new Map<string, string>();
  for (const u of NCA_ECC_UNITS) {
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

async function ensureNcaEccDependencies(
  deps: SeedDeps,
  idByKey: Map<string, string>,
): Promise<void> {
  for (const dependency of NCA_ECC_DEPENDENCIES) {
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

export async function seedNcaEccDemoSourceUnits(
  deps: SeedDeps,
  organizationId: string,
): Promise<{
  created: boolean;
  policySourceId: string | null;
  unitIdByKey: Map<string, string>;
}> {
  const existing = await deps.sources.findPolicySourceByKeyInOrg(
    organizationId,
    NCA_ECC_SOURCE_KEY,
  );
  if (existing) {
    const idByKey = await ensureNcaEccUnits(deps, existing.id);
    await ensureNcaEccDependencies(deps, idByKey);
    return {
      created: false,
      policySourceId: existing.id,
      unitIdByKey: idByKey,
    };
  }

  const policySource = await deps.sources.createPolicySource({
    organizationId,
    sourceKey: NCA_ECC_SOURCE_KEY,
    name: NCA_ECC_NAME,
    jurisdiction: "SA",
    publisher: "National Cybersecurity Authority",
    version: "ECC - 2: 2024",
    sourceUrl: NCA_ECC_SOURCE_URL,
    profile: NCA_ECC_PROFILE,
  });

  const idByKey = await ensureNcaEccUnits(deps, policySource.id);
  await ensureNcaEccDependencies(deps, idByKey);

  return {
    created: true,
    policySourceId: policySource.id,
    unitIdByKey: idByKey,
  };
}
