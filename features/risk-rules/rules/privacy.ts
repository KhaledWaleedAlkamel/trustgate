import type { Rule } from "../types";

export const PRIVACY_RULES: Rule[] = [
  {
    id: "PC.PARTNER_DATA_DISCLOSURE",
    pattern:
      /\b(?:(?:we\s+may\s+)?(?:share|disclose|provide)\b[\s\S]{0,180}?\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information|order\s+information|contact\s+details|customer\s+support\s+history)\b[\s\S]{0,180}?\b(?:selected\s+partners?|partners?|third[-\s]?part(?:y|ies)|vendors?)\b|(?:selected\s+partners?|partners?|third[-\s]?part(?:y|ies)|vendors?)\s+may\s+(?:access(?:\s+and\s+use)?|use|collect|process)\s+(?:this\s+information|personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information))\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data disclosure to partners",
    explanation:
      "Sharing, disclosure, access, or use of customer personal data by partners or third parties requires privacy review.",
  },
  {
    id: "PC.CLIENT_NAME",
    pattern: /\bclient\s+name\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Client identifier referenced",
    explanation: "References to a client name in outbound content may breach confidentiality.",
  },
  {
    id: "PC.CUSTOMER_PHONE",
    pattern: /\bcustomer\s+phone(?:\s+number)?\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Customer phone number referenced",
    explanation: "Phone numbers are personal data. Redact before publishing or sharing externally.",
  },
  {
    id: "PC.PERSONAL_DATA",
    pattern: /\bpersonal\s+data\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data referenced",
    explanation: "Statements about personal data trigger privacy-law review.",
  },
  {
    id: "PC.CONFIDENTIAL",
    pattern: /\bconfidential\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Confidential information referenced",
    explanation: "Material marked confidential should not appear in published or outbound copy.",
  },
];
