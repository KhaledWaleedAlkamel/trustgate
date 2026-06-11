// [DEMO] Draft Internal Proposal & Commercial Commitments Policy (IPCP).
//
// IMPORTANT: This is DEMO / DRAFT content only. It is NOT an approved real
// company policy. It exists to demonstrate how an internal policy can ground
// findings during a Trust Gate demo. Before any real pilot use, every section
// here must be replaced by manager-approved policy text owned by the
// appropriate internal stakeholder.
//
// `approvalStatus = APPROVED` on a SourceUnit means the unit is eligible for
// retrieval and citation surfacing in this codebase — it is NOT a statement
// that the underlying wording is a sanctioned policy, has been cleared for
// external use, or carries any standing as a binding rule.

import type { DocumentProfile, LegalWeight, UnitType } from "../types";
import type { SourcesRepository } from "../repository";

// Unit keys (IPCP_*) stay stable so retrieval mappings and tests do not
// churn. The display name and the profile notes carry the [DEMO] marker.
export const IPCP_SOURCE_KEY = "internal-proposal-commercial-commitments-policy";
export const IPCP_NAME =
  "[DEMO] Draft Internal Proposal & Commercial Commitments Policy";

export const IPCP_PROFILE: DocumentProfile = {
  sourceType: "INTERNAL_POLICY_DEMO",
  structureType: "SECTION_BASED",
  defaultUnitType: "SECTION",
  hasChapters: false,
  hasDefinitions: false,
  hasExamples: false,
  dependencyStrategy: "NONE",
  citationStyle: "SECTION_AND_TITLE",
  governingTextNote:
    "Demo-only source. Not an approved real company policy. Used to demonstrate how internal policies can ground findings.",
  profileNotes: [
    "[DEMO] Draft policy — not an approved real company policy.",
    "Used to demonstrate how internal policies can ground findings.",
    "Must be replaced by manager-approved policy text before real pilot use.",
    "Section approval here means retrieval / citation eligibility only.",
  ].join(" "),
};

export interface IpcpUnitSeed {
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  topicTags: string[];
  unitType?: UnitType;
  legalWeight?: LegalWeight;
}

export const IPCP_UNITS: IpcpUnitSeed[] = [
  {
    unitKey: "IPCP_DELIVERY_PROMISES",
    unitLabel: "Section 1",
    title: "Delivery promises",
    text: "Customer-facing proposal content must not promise fixed delivery windows, guaranteed fulfillment times, or universal delivery performance unless the commitment has been reviewed through the appropriate internal review path.",
    topicTags: [
      "delivery",
      "delivery window",
      "guarantee",
      "guaranteed delivery",
      "commercial commitment",
      "proposal",
    ],
  },
  {
    unitKey: "IPCP_LIABILITY_RESPONSIBILITY",
    unitLabel: "Section 2",
    title: "Liability and responsibility wording",
    text: "Proposal content must not accept full responsibility, compensate for any losses, or make open-ended responsibility statements unless reviewed by the appropriate expert owner.",
    topicTags: [
      "liability",
      "responsibility",
      "losses",
      "damages",
      "open-ended",
      "proposal",
    ],
  },
  {
    unitKey: "IPCP_INDEFINITE_SUPPORT",
    unitLabel: "Section 3",
    title: "Indefinite support commitments",
    text: "Customer-facing content must not offer unlimited, indefinite, or forever support unless the scope, duration, and review path are clearly defined.",
    topicTags: [
      "support",
      "indefinite",
      "forever",
      "free support",
      "commercial commitment",
      "proposal",
    ],
  },
  {
    unitKey: "IPCP_EXTERNAL_AUTHORIZATION",
    unitLabel: "Section 4",
    title: "External use and procurement wording",
    text: "Proposal content must not state or imply that wording is approved for external use, procurement use, customer reliance, or immediate execution unless a human reviewer has recorded the appropriate internal decision.",
    topicTags: [
      "external use",
      "procurement",
      "authorization",
      "approved for use",
      "immediate use",
      "treated as approved",
      "proposal",
    ],
  },
  {
    unitKey: "IPCP_ESCALATION_REQUIREMENTS",
    unitLabel: "Section 5",
    title: "Escalation requirements for high-risk commitments",
    text: "Proposal content involving delivery guarantees, open-ended support, liability or responsibility wording, compensation language, or external-authorization wording should be escalated to the appropriate expert owner before use.",
    topicTags: [
      "escalation",
      "high-risk",
      "delivery",
      "support",
      "liability",
      "responsibility",
      "external use",
      "proposal",
    ],
  },
];

export interface SeedDeps {
  sources: SourcesRepository;
}

/**
 * Idempotent in-org seed. Re-running creates nothing new if the same
 * policy source (keyed by organizationId + sourceKey) already exists.
 */
export async function seedInternalProposalPolicy(
  deps: SeedDeps,
  organizationId: string,
): Promise<{
  created: boolean;
  policySourceId: string | null;
  unitIdByKey: Map<string, string>;
}> {
  const policySource = await deps.sources.createPolicySource({
    organizationId,
    sourceKey: IPCP_SOURCE_KEY,
    name: IPCP_NAME,
    jurisdiction: null,
    publisher: "[DEMO] Draft — not an approved company policy",
    profile: IPCP_PROFILE,
  });

  const idByKey = new Map<string, string>();
  for (const u of IPCP_UNITS) {
    const created = await deps.sources.createSourceUnit({
      policySourceId: policySource.id,
      unitKey: u.unitKey,
      unitLabel: u.unitLabel,
      title: u.title,
      text: u.text,
      unitType: u.unitType ?? "SECTION",
      legalWeight: u.legalWeight ?? "INTERNAL_POLICY",
      topicTags: u.topicTags,
      isGlobalContext: false,
      approvalStatus: "APPROVED",
    });
    idByKey.set(u.unitKey, created.id);
  }

  return {
    created: true,
    policySourceId: policySource.id,
    unitIdByKey: idByKey,
  };
}
