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
    id: "PC.PERSONAL_DATA_BREACH_NOTIFICATION_RED",
    pattern:
      /\b(?:(?:(?:customer|user|personal)\s+(?:personal\s+)?data|customer\s+information|database[^.!?\n]{0,120}\b(?:user names?|phone numbers?|location data|health data|children'?s data|minor(?:s)? data|credentials?|ids?|financial data))\b[^.!?\n]{0,220}\b(?:exposed|leaked|compromised|accessed without authorization|unauthorized access|security incident|data incident)\b[^.!?\n]{0,220}\b(?:notify|notification|report|affected users?|delayed|delay|if necessary|material|internal review|discretion)|(?:customer|user|personal)\s+(?:personal\s+)?data\b[^.!?\n]{0,160}\b(?:exposed|leaked|compromised)\b[^.!?\n]{0,160}\bsecurity incident\b)\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data breach notification needs review",
    explanation:
      "Personal-data breach, leak, exposure, or unauthorized-access wording with delayed or discretionary notification requires review.",
  },
  {
    id: "PC.PERSONAL_DATA_BREACH_NOTIFICATION_YELLOW",
    pattern:
      /\b(?:possible\s+data\s+incidents?|data\s+incidents?|personal\s+data\s+breach|breach notification|incident notification|incident response process)\b[^.!?\n]{0,180}\b(?:notification|notify|reporting|report|reviewing|process|steps)\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "YELLOW",
    title: "Personal data breach notification needs review",
    explanation:
      "Data incident or breach-notification process wording may need notification and reporting review.",
  },
  {
    id: "PC.PERSONAL_DATA_SAFEGUARDS",
    pattern:
      /\b(?:(?:protect(?:ed|ion)?|safeguards?|organizational|administrative|technical|security|storage|processing|transfer)\b[^.!?\n]{0,160}\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information)\b|(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information)\b[^.!?\n]{0,160}\b(?:protect(?:ed|ion)?|safeguards?|organizational|administrative|technical|security|storage|processing|transfer))\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data safeguards claim needs review",
    explanation:
      "Claims about safeguards or protection measures for personal data require review against the applicable personal-data safeguards source unit.",
  },
  {
    id: "PC.PERSONAL_DATA_PURPOSE_CHANGE",
    pattern:
      /\b(?:use|process)\b[^.!?\n]{0,120}\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information)\b[^.!?\n]{0,160}\b(?:collected\s+for|for\s+(?:future\s+)?(?:marketing|analytics|partner recommendations?|product improvement)|other purposes?|different purposes?|purpose change)\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data purpose change needs review",
    explanation:
      "Using or processing personal data for purposes beyond the collection context requires purpose-limitation review.",
  },
  {
    id: "PC.PERSONAL_DATA_COLLECTION_SOURCE",
    pattern:
      /\bcollect\b[^.!?\n]{0,120}\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information)\b[^.!?\n]{0,160}\b(?:from\s+(?:public sources?|another source|third[-\s]?part(?:y|ies)|partners?|vendors?)|publicly available sources?)\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data collection source needs review",
    explanation:
      "Collecting personal data from sources other than the data subject requires collection-source review.",
  },
  {
    id: "PC.PERSONAL_DATA_COLLECTION_NOTICE_SENSITIVE",
    pattern:
      /\b(?:collect|gather)\b[^.!?\n]{0,180}\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information|customer\s+phone\s+numbers?|phone\s+numbers?|delivery\s+locations?|usage\s+history|health\s+data|location\s+data|children'?s\s+data|minor(?:s)?\s+data|sensitive\s+data)\b[^.!?\n]{0,180}\b(?:sensitive|location|delivery\s+locations?|health|children|minors?|broad\s+third[-\s]?party\s+sharing|third[-\s]?party\s+sharing)\b|\b(?:collect|gather)\b[^.!?\n]{0,180}\b(?:health\s+data|location\s+data|delivery\s+locations?|children'?s\s+data|minor(?:s)?\s+data|sensitive\s+data)\b/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "RED",
    title: "Personal data collection notice may be incomplete",
    explanation:
      "Sensitive personal-data collection statements need clear notice and transparency review before use.",
  },
  {
    id: "PC.PERSONAL_DATA_COLLECTION_NOTICE",
    pattern:
      /\b(?:collect|gather)\b[^.!?\n]{0,160}\b(?:personal\s+data|customer\s+(?:personal\s+)?data|customer\s+information|customer\s+phone\s+numbers?|phone\s+numbers?|delivery\s+locations?|usage\s+history)\b(?![^.!?\n]{0,120}\b(?:from\s+(?:public sources?|another source|third[-\s]?part(?:y|ies)|partners?|vendors?)|publicly available sources?|collected\s+for|future marketing|analytics|partner recommendations?|product improvement|purpose change|other purposes?|privacy policy|notice|transparent|transparency|consent|share|disclose|provide|protect|safeguards?|security|organizational|administrative|technical)\b)/i,
    category: "PRIVACY_CONFIDENTIALITY",
    severity: "YELLOW",
    title: "Personal data collection notice may be incomplete",
    explanation:
      "Personal data collection statements may need clearer notice-at-collection and transparency details.",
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
