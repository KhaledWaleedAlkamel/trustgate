// Saudi E-Commerce Law ingestion fixture — all 26 articles.
//
// Provenance: source_documents/external/ksa/ecommerce-law/E-Commerce-Law-EN.pdf
// (Royal Decree M/126, 10/07/2019; Bureau of Experts official English
// translation — the Arabic version is the governing text). SHA-256 below.
//
// Article-based (like PDPL): the article is the citable unit. Coexists with the
// legacy 26-unit `sa-ecommerce-law` demo seed under a distinct sourceKey.
//
// Status: DRAFT. Structure machine-checked; text is a faithful transcription
// pending human verification before approval (retrieval/citation eligibility
// only, not legal sign-off).

import type {
  IngestionDocumentDraftInput,
  SourceUnitDraftInput,
} from "../contract";

export const ECL_FILE_HASH =
  "920c1cbf4e631e682a981965eb49b37b1250a89b7ab1bdcf0ff649fbba3ef212";

const units: SourceUnitDraftInput[] = [
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_1", unitLabel: "Article 1",
    title: "Definitions",
    text: "In this Law the following terms shall have the meanings assigned thereto. E-Commerce: an activity of economic nature undertaken by a service provider and a consumer through electronic means to sell products, provide services, advertise the same, or exchange data related thereto. Merchant: a person registered in the Commercial Register who practices e-commerce. Practitioner: a person who practices e-commerce but is not registered in the Commercial Register. Service Provider: a merchant or practitioner. Consumer: a person who engages in e-commerce to obtain products or services. Contract: an agreement concluded electronically between parties. E-Shop: an electronic platform through which a service provider displays or sells a product, provides a service, advertises the same, or exchanges data. Electronic Advertisement: any advertisement carried out by a service provider via electronic means to directly or indirectly promote the sale of a product or the provision of a service. Electronic Means: any information and communications technology (ICT) medium.",
    unitType: "DEFINITIONS", legalWeight: "CONTEXT_ONLY",
    topicTags: ["definitions"], isGlobalContext: true, dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_2", unitLabel: "Article 2",
    title: "Scope of application",
    text: "The provisions of this Law shall apply to: a) service providers in the Kingdom; b) practitioners outside the Kingdom who offer products or services to consumers in the Kingdom in a manner that enables them to have access thereto; and c) consumers.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["scope"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_3", unitLabel: "Article 3",
    title: "Business address of a service provider",
    text: "For the purposes of this Law, the business address of a service provider is: for a merchant, the address in the Commercial Register; for a practitioner, the address in his e-shop. Where there are multiple places of business, the address is the one most closely connected to the contract. Use of a domain or e-mail address connected to a specific country shall not create a presumption that the business address is located in that country.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["e-commerce-disclosure" as never, "scope"].filter((t) => t !== "e-commerce-disclosure") as string[],
    dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_4", unitLabel: "Article 4",
    title: "Rectification of consumer error",
    text: "If a consumer makes an error in an electronic communication made through an ICT medium that cannot be rectified, he may notify the service provider of such error as soon as he becomes aware of it within the time limit prescribed by the Regulations. Such notification shall be deemed rectification of the error, unless the consumer has used or benefited from the service provider's product or service.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consumer-protection", "contract-terms"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_5", unitLabel: "Article 5",
    title: "Protection of consumer personal data and communications",
    text: "A service provider shall not retain a consumer's personal data or electronic communications except for the period required by the nature of the transaction, unless a different period is agreed. Necessary measures shall protect the confidentiality of such data. A service provider shall not use a consumer's personal data or electronic communications for unauthorized or impermissible purposes, nor disclose the same to other entities, whether at no cost or for a consideration, unless the consumer consents to such disclosure or is required by law.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consumer-protection", "disclosure", "consent", "retention"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_6", unitLabel: "Article 6",
    title: "Service provider disclosure in the e-shop",
    text: "A service provider shall disclose the following in his e-shop: a) his name or any identifying characteristic, and his address, unless registered with an e-shop authentication entity; b) his contact information; c) the name and number of his commercial registration, if any, or any other publicly available register; and d) any other data specified by the Regulations.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consumer-protection", "transparency-notice"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_7", unitLabel: "Article 7",
    title: "Pre-contract statement of terms and information",
    text: "A service provider shall provide the consumer with a statement that includes the terms and conditions of the contract, in addition to: a) procedures to conclude the contract; b) information related to the service provider; c) basic characteristics of the products or services; d) total price, including all charges and taxes, and delivery fees, if any; e) arrangements relating to payment, processing, and delivery; f) warranty information, if any; and g) any other information specified by the Regulations.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["pricing-transparency", "contract-terms", "warranty"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_8", unitLabel: "Article 8",
    title: "Itemized invoice",
    text: "Upon conclusion of a contract, the service provider shall provide the consumer with an itemized invoice stating the total price, including all charges and taxes, and delivery fees, if any, as well as the date and place of delivery, as specified by the Regulations.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["e-invoice", "pricing-transparency"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_9", unitLabel: "Article 9",
    title: "Disclosure for regulated professions",
    text: "A service provider practicing a regulated profession which requires a license or permit shall disclose: a) the agency he is registered with and the details of the license or permit; b) his professional title and the granting country; and c) any other information specified by the Regulations.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consumer-protection", "transparency-notice"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_10", unitLabel: "Article 10",
    title: "Electronic advertisement — binding nature and required content",
    text: "An electronic advertisement shall be deemed an integral part of the contract and shall be legally binding. An electronic advertisement shall include: a) the name of the advertised product or service; b) the name of the service provider and any identifying characteristic, unless registered with an e-shop authentication entity; c) the contact information of the service provider; and d) any other information specified by the Regulations.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["advertising", "contract-terms"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_11", unitLabel: "Article 11",
    title: "Prohibited advertisement content",
    text: "An electronic advertisement must not include: a) a false offer, statement, or claim, or a misrepresentation that directly or indirectly deceives or misleads a consumer; or b) a logo or trademark that is either counterfeit or that the service provider does not hold the right to use.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["misleading-claims", "advertising", "consumer-protection"],
    dependencies: [{ toUnitKey: "ECL_ART_10", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_12", unitLabel: "Article 12",
    title: "Rectification or withdrawal of violating advertisements",
    text: "Without prejudice to the penalties stipulated in Article 18 of this Law, if a service provider is proved to have violated any of the provisions of Article 10(2) or Article 11, the Ministry may compel the service provider to rectify the violation or withdraw the advertisement within one day from the date of notification.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["advertising", "misleading-claims", "enforcement"],
    dependencies: [
      { toUnitKey: "ECL_ART_10", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "ECL_ART_11", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "ECL_ART_18", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_13", unitLabel: "Article 13",
    title: "Consumer right of rescission",
    text: "Without prejudice to contractual and regulatory warranty provisions, a consumer may rescind the contract within seven days following receipt of the product or the date of the service contract, provided he has not used the product, received the service, or benefitted from either one; the consumer bears the cost of rescinding unless agreed otherwise. A consumer may not rescind in cases including: customized products made at the consumer's request (except defective ones); used videotapes, records, compact discs, or software; newspapers, magazines, books or other publications; accommodation, transportation, or catering services; and downloadable software (except faulty software).",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["refund-return", "consumer-protection"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_14", unitLabel: "Article 14",
    title: "Delivery delay and rescission",
    text: "Unless the parties agree to extend the delivery or execution date, the consumer is entitled to rescind the contract if the service provider delays delivery or execution for more than 15 days from the date of concluding the contract or the agreed date, and to demand a refund of amounts paid and any other costs due to the delay, unless the delay is due to force majeure. A service provider shall notify the consumer of any anticipated delay or circumstances that may affect delivery or execution.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["delivery-terms", "refund-return", "consumer-protection"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_15", unitLabel: "Article 15",
    title: "E-shop registration in the Commercial Register",
    text: "A merchant shall register his e-shop in the Commercial Register pursuant to the Law of Commercial Register. The Regulations shall specify the necessary requirements.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["merchant-registration"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_16", unitLabel: "Article 16",
    title: "Ministry oversight of the e-commerce sector",
    text: "The Ministry shall oversee the e-commerce sector and shall issue, as needed, the rules necessary to regulate the sector, including e-shop authentication entities and electronic platforms acting as intermediaries between a service provider and a consumer, for the purpose of enhancing e-commerce and ensuring the safety of its transactions.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_17", unitLabel: "Article 17",
    title: "Blocking an e-shop for violations",
    text: "If a service provider violates any provision of this Law or its Regulations, the Minister or his designee may, in urgent cases, issue a decision to partially or completely block his e-shop, in coordination with the competent authority, until the violation is rectified or decided upon, and refer the violation to the committee stipulated in Article 19(1) within a maximum of three days from the date of blocking, provided the committee issues its decision within 10 days from the date of referral.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["enforcement", "penalties"],
    dependencies: [{ toUnitKey: "ECL_ART_19", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_18", unitLabel: "Article 18",
    title: "Penalties",
    text: "Without prejudice to any harsher penalty provided for in other laws, a person who violates any of the provisions of this Law or its Regulations shall be subject to one or more of the following penalties: a) a warning; b) a fine not exceeding 1,000,000 riyals; c) temporary or permanent suspension of the e-commerce activity; and d) blocking the e-shop, partially or completely, temporarily or permanently, in coordination with the competent authority.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_19", unitLabel: "Article 19",
    title: "Violation committees and proportionate penalties",
    text: "One or more committees shall be formed pursuant to a decision by the Minister to consider violations and impose the penalties stipulated in Article 18, provided the committee is composed of not less than three members, including at least a legal advisor, and decisions are issued by majority vote. The penalty imposed shall be proportionate with the gravity and frequency of the violation, the damage it caused to others, and the size of the activity of the service provider.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"],
    dependencies: [{ toUnitKey: "ECL_ART_18", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_20", unitLabel: "Article 20",
    title: "Right of appeal",
    text: "Any person may appeal a decision issued against him pursuant to this Law before the Administrative Court in accordance with the Law of Procedures before the Board of Grievances.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["enforcement", "compensation"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_21", unitLabel: "Article 21",
    title: "Publication of the verdict",
    text: "A decision imposing a penalty may include the publication of the verdict at the expense of the violator in one or more local newspapers published in the area where he resides, or through any other appropriate medium, depending on the type, gravity, and impact of the violation, provided the publication takes place after the decision becomes unappealable or the judgment becomes final.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_22", unitLabel: "Article 22",
    title: "Jurisdiction over disputes and compensation",
    text: "The competent court shall rule on disputes, including compensation claims arising from the implementation of this Law.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["compensation", "enforcement"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_23", unitLabel: "Article 23",
    title: "Monitoring and inspection",
    text: "Monitoring and inspecting e-commerce transactions and detecting any violations of this Law and its Regulations shall be carried out by employees appointed pursuant to a decision by the Minister.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_24", unitLabel: "Article 24",
    title: "Application of other laws where silent",
    text: "In cases where this Law is silent, e-commerce shall be subject to the provisions of the Electronic Transactions Law and other relevant laws.",
    unitType: "ARTICLE", legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_25", unitLabel: "Article 25",
    title: "Issuance of the Regulations",
    text: "The Minister shall issue the Regulations within 90 days from the date of publication of this Law in the Official Gazette, and they shall enter into force on the date this Law becomes effective.",
    unitType: "ARTICLE", legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope"], dependencies: [],
  },
  {
    sourceKey: "sa-ecommerce-law-full", unitKey: "ECL_ART_26", unitLabel: "Article 26",
    title: "Entry into force",
    text: "This Law shall enter into force 90 days following its publication in the Official Gazette.",
    unitType: "ARTICLE", legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope"], dependencies: [],
  },
];

export const ECL_DRAFT: IngestionDocumentDraftInput = {
  sourceKey: "sa-ecommerce-law-full",
  name: "Saudi E-Commerce Law",
  language: "en",
  jurisdiction: "Saudi Arabia",
  publisher: "Bureau of Experts at the Council of Ministers",
  version: "Royal Decree M/126 (10/07/2019)",
  fileHash: ECL_FILE_HASH,
  profile: {
    sourceType: "LAW",
    structureType: "ARTICLE_BASED",
    defaultUnitType: "ARTICLE",
    hasChapters: false,
    hasDefinitions: true,
    hasExamples: false,
    dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
    citationStyle: "ARTICLE_AND_TITLE",
    governingTextNote:
      "Bureau of Experts official English translation; the Arabic version is the governing text. Text pending human verification.",
    profileNotes: "All 26 articles. Article 11 (prohibited misleading advertising) is the key claim-review anchor.",
  },
  units,
};
