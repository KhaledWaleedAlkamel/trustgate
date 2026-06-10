import type { DocumentProfile, LegalWeight, UnitType } from "../types";

export const ECL_SOURCE_KEY = "sa-ecommerce-law";
export const ECL_NAME = "Saudi E-Commerce Law";

export const ECL_PROFILE: DocumentProfile = {
  sourceType: "LAW",
  structureType: "ARTICLE_BASED",
  defaultUnitType: "ARTICLE",
  hasChapters: false,
  hasDefinitions: true,
  hasExamples: false,
  dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
  citationStyle: "ARTICLE_AND_PAGE",
  governingTextNote: "English translation is for guidance; Arabic text governs.",
  profileNotes:
    "26 articles, no chapters. Article 1 = definitions (global). Article 24 = cross-law.",
};

export interface ArticleSeed {
  num: number;
  title: string;
  unitType?: UnitType;
  legalWeight?: LegalWeight;
  isGlobalContext?: boolean;
  topicTags?: string[];
  pageStart?: number;
  pageEnd?: number;
}

// One-line article definitions. Defaults: unitType ARTICLE, legalWeight BINDING.
// `text` is a placeholder until the document is profiled and ingested.
export const ECL_ARTICLES: ArticleSeed[] = [
  { num: 1, title: "Definitions", unitType: "DEFINITIONS", isGlobalContext: true, topicTags: ["definitions"] },
  { num: 2, title: "Scope of application" },
  { num: 3, title: "Service provider obligations" },
  { num: 4, title: "Pre-contract disclosures" },
  { num: 5, title: "Consumer personal data protection", topicTags: ["privacy", "personal-data"] },
  { num: 6, title: "Service provider identity disclosure" },
  { num: 7, title: "Contract formation" },
  { num: 8, title: "Acknowledgement of receipt" },
  { num: 9, title: "Electronic communications" },
  { num: 10, title: "Advertising compliance", topicTags: ["advertising"] },
  { num: 11, title: "Disclosure requirements in advertising", topicTags: ["advertising"] },
  { num: 12, title: "Prohibited advertising practices", topicTags: ["advertising"] },
  { num: 13, title: "Cancellation rights", topicTags: ["refund", "cancellation"] },
  { num: 14, title: "Refund and delivery requirements", topicTags: ["refund", "delivery"] },
  { num: 15, title: "Restrictions on goods and services" },
  { num: 16, title: "Record keeping" },
  { num: 17, title: "Inspection and oversight" },
  { num: 18, title: "Penalties for violations", topicTags: ["penalties"] },
  { num: 19, title: "Aggravating factors" },
  { num: 20, title: "Confiscation and corrective measures" },
  { num: 21, title: "Complaints procedure" },
  { num: 22, title: "Jurisdiction of the competent committee" },
  { num: 23, title: "Appeals" },
  {
    num: 24,
    title: "Application of related laws",
    unitType: "CROSS_LAW_CONTEXT",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["cross-law"],
  },
  { num: 25, title: "Implementing regulations" },
  { num: 26, title: "Publication and effective date" },
];
