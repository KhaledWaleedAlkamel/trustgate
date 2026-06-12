import type { Rule } from "../types";

// Wording that implies external authorization or automatic clearance for use.
// Trust Gate is internal-only and never authorizes external use — these
// phrases are RED and require escalation.

export const REGULATORY_RULES: Rule[] = [
  {
    id: "RC.NCA_INCIDENT_THREAT_MANAGEMENT_RED",
    pattern:
      /\b(?:cybersecurity\s+incidents?[^.!?\n]{0,160}\b(?:handled\s+informally|escalation\s+is\s+optional|optional\s+unless|management\s+decides)|(?:fully|100\s*%)\s+compliant[^.!?\n]{0,120}\b(?:nca|ecc|essential\s+cybersecurity\s+controls?)\b[^.!?\n]{0,120}\b(?:incident\s+and\s+threat|incident\s+response|threat\s+management|monitoring|escalation|reporting)\b[^.!?\n]{0,160}\b(?:do\s+not\s+need|no\s+additional|unnecessary|without\s+evidence)|(?:nca|ecc|essential\s+cybersecurity\s+controls?)\b[^.!?\n]{0,120}\b(?:incident\s+and\s+threat|incident\s+response|threat\s+management)\b[^.!?\n]{0,160}\b(?:fully\s+compliant|do\s+not\s+need|no\s+additional|unnecessary)|security\s+events?[^.!?\n]{0,120}\b(?:reviewed\s+manually|manual(?:ly)?\s+once\s+a\s+month)[^.!?\n]{0,160}\b(?:incident\s+reporting|reporting)\b[^.!?\n]{0,120}\b(?:delayed|after\s+business\s+impact|business\s+impact)|\b(?:incident\s+response|threat\s+management|incident\s+reporting|monitoring|detection|escalation)\b[^.!?\n]{0,160}\b(?:optional|delayed|informal|manual-only|manually\s+once\s+a\s+month|not\s+reported|not\s+escalated|unnecessary))\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "Cybersecurity incident and threat management claim needs review",
    explanation:
      "Incident response, threat management, monitoring, escalation, or reporting claims need evidence and human reviewer escalation before use.",
  },
  {
    id: "RC.NCA_INCIDENT_THREAT_MANAGEMENT_YELLOW",
    pattern:
      /\b(?:incident\s+response|threat\s+management|security\s+events?|incident\s+reporting|monitoring|detection|escalation)\b[^.!?\n]{0,180}\b(?:process|covers?|controls?|requirements?|readiness|handled|reviewed|reported|managed)\b|\b(?:process|controls?|requirements?|readiness)\b[^.!?\n]{0,180}\b(?:incident\s+response|threat\s+management|security\s+events?|incident\s+reporting|monitoring|detection|escalation)\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "YELLOW",
    title: "Cybersecurity incident and threat management claim needs review",
    explanation:
      "Incident response or threat management wording may need scope, evidence, and owner review before use.",
  },
  {
    id: "RC.NCA_CYBERSECURITY_COMPLIANCE_CLAIM",
    pattern:
      /\b(?:(?:fully|100\s*%)\s+(?:compliant|comply)|meets?\s+all|guarantees?|always\s+protected|no\s+risk|no\s+review\s+needed)\b[^.!?\n]{0,140}\b(?:nca|ecc|essential\s+cybersecurity\s+controls?|saudi\s+cybersecurity\s+requirements?|cybersecurity\s+controls?|access\s+control|data\s+protection|third[-\s]?party\s+cybersecurity)\b|\b(?:nca|ecc|essential\s+cybersecurity\s+controls?|saudi\s+cybersecurity\s+requirements?|cybersecurity\s+controls?|access\s+control|data\s+protection|third[-\s]?party\s+cybersecurity)\b[^.!?\n]{0,140}\b(?:(?:fully|100\s*%)\s+(?:compliant|comply)|meets?\s+all|guarantees?|always\s+protected|no\s+risk|no\s+review\s+needed)\b|\b(?:third[-\s]?party\s+vendors?|vendors?|external\s+part(?:y|ies)|service\s+providers?)\b[^.!?\n]{0,120}\bmust\s+meet\b[^.!?\n]{0,120}\bcybersecurity\s+requirements?\b|\bnca[-\s]?compliant\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "NCA cybersecurity compliance claim needs evidence",
    explanation:
      "Broad or absolute NCA/cybersecurity compliance wording needs scope, evidence, and human reviewer escalation before use.",
  },
  {
    id: "RC.APPROVED_FOR_IMMEDIATE_USE",
    pattern: /\bapproved\s+for\s+immediate(?:\s+procurement)?\s+use\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "Implies external authorization for use",
    explanation:
      'Phrases like "approved for immediate use" or "approved for immediate procurement use" imply an external authorization Trust Gate does not grant. Remove or qualify as an internal draft.',
  },
  {
    id: "RC.TREATED_AS_APPROVED",
    pattern: /\btreated\s+as\s+approved\b/i,
    category: "REGULATORY_COMPLIANCE",
    severity: "RED",
    title: "Implies automatic approval",
    explanation:
      '"Treated as approved" implies an automatic clearance pathway. Every review remains pending a human reviewer\'s internal decision.',
  },
];
