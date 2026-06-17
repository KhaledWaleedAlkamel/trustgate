// Golden PDPL ingestion fixture — the complete Personal Data Protection Law,
// all 43 articles, as a hand-verified IngestionDocumentDraft.
//
// Provenance: source_documents/external/ksa/pdpl/Personal Data English
// V2-23April2023- Reviewed.pdf (16 pages, SHA-256 below). Issued by Royal Decree
// M/19; amended by M/148 (27/03/2023).
//
// Status: DRAFT. The STRUCTURE (units, keys, edges, global flags, tags, weights,
// lifecycle) is locked and machine-checked by tests. The exact TEXT is a faithful
// transcription that a human must verify against the PDF before approval (the
// Step 3 approval gate). Nothing here is retrievable until APPROVED.
//
// Edge origin convention:
//   EXPLICIT_REFERENCE — the article text literally names another "Article (X)".
//   SEMANTIC           — no textual reference, meaning overlaps.

import type {
  IngestionDocumentDraftInput,
  SourceUnitDraftInput,
} from "../contract";

export const PDPL_FILE_HASH =
  "f832f3024543ddf3efdbabbae14d6b302d07fcde8e3e9bb2ef7abbeb84b0790c";

const units: SourceUnitDraftInput[] = [
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_1",
    unitLabel: "Article 1",
    title: "Definitions",
    text:
      "For the purpose of implementing this Law, the following terms shall have the meanings assigned thereto, unless the context requires otherwise: Personal Data: Any data, regardless of its source or form, that may lead to identifying an individual specifically, or that may directly or indirectly make it possible to identify an individual, including name, personal identification number, addresses, contact numbers, license numbers, records, personal assets, bank and credit card numbers, photos and videos of an individual, and any other data of personal nature. Processing: Any operation carried out on Personal Data by any means, whether manual or automated, including collecting, recording, saving, indexing, organizing, formatting, storing, modifying, updating, consolidating, retrieving, using, disclosing, transmitting, publishing, sharing, linking, blocking, erasing and destroying data. Collection: The collection of Personal Data by Controller in accordance with the provisions of this Law. Disclosure: Enabling any person - other than the Controller or the Processor - to access, collect or use personal data by any means and for any purpose. Publishing: Transmitting or making available any Personal Data using any written, audio or visual means. Sensitive Data: Personal Data revealing racial or ethnic origin, or religious, intellectual or political belief, data relating to security criminal convictions and offenses, biometric or Genetic Data, Health Data, and data that indicates that one or both of the individual's parents are unknown. Data Subject: The individual to whom the Personal Data relate. Public Entity: Any ministry, department, public institution or public authority, or any affiliated entity. Controller: Any Public Entity, natural person or private legal person that specifies the purpose and manner of Processing Personal Data. Processor: Any Public Entity, natural person or private legal person that processes Personal Data for the benefit and on behalf of the Controller.",
    unitType: "DEFINITIONS",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["definitions"],
    isGlobalContext: true,
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_2",
    unitLabel: "Article 2",
    title: "Scope of application",
    text:
      "The Law applies to any Processing of Personal Data related to individuals that takes place in the Kingdom by any means, including the Processing of Personal Data related to individuals residing in the Kingdom by any party outside the Kingdom. This includes the data of the deceased if it would lead to them or a member of their family being identified specifically. The scope of applying the Law excludes the individual's Personal Data Processing for purposes that do not go beyond personal or family use, as long as the Data Subject did not publish or disclose it to others.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["scope"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_3",
    unitLabel: "Article 3",
    title: "Relationship to other laws",
    text:
      "The provisions and procedures stated in this Law shall not prejudice any provision that grants a right to the Data Subject or confers better protection to Personal Data pursuant to any other law or an international agreement to which the Kingdom is a party.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["scope"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_4",
    unitLabel: "Article 4",
    title: "Rights of the Data Subject",
    text:
      "Data Subject shall have the following rights pursuant to this Law and as set out in the Regulations: 1- The right to be informed about the legal basis and the purpose of the Collection of their Personal Data. 2- The right to access their Personal Data held by the Controller, in accordance with the rules and procedures set out in the Regulations, and without prejudice to the provisions of Article (9) of this Law. 3- The right to request obtaining their Personal Data held by the Controller in a readable and clear format. 4- The right to request correcting, completing, or updating their Personal Data held by the Controller. 5- The right to request a Destruction of their Personal Data held by the Controller when such Personal Data is no longer needed, without prejudice to the provisions of Article (18) of this Law.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-subject-rights", "access-rights"],
    dependencies: [
      { toUnitKey: "PDPL_ART_9", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "PDPL_ART_18", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_5",
    unitLabel: "Article 5",
    title: "Consent",
    text:
      "Except for the cases stated in this Law, neither Personal Data may be processed nor the purpose of Personal Data Processing may be changed without the consent of the Data Subject. The Regulations shall set out the conditions of the consent, the cases in which the consent must be explicit, and the terms and conditions related to obtaining the consent of the legal guardian if the Data Subject fully or partially lacks legal capacity. In all cases, Data Subject may withdraw the consent at any time; the Regulations determine the necessary controls for such case.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["consent"],
    dependencies: [
      { toUnitKey: "PDPL_ART_1", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_6",
    unitLabel: "Article 6",
    title: "Processing without consent",
    text:
      "In the following cases, Processing of Personal Data shall not be subject to the consent referred to in Paragraph (1) of Article (5) herein: 1- If the Processing serves actual interests of the Data Subject but communicating with the Data Subject is impossible or difficult. 2- If the Processing is pursuant to another law or in implementation of a previous agreement to which the Data Subject is a party. 3- If the Controller is a Public Entity and the Processing is required for security purposes or to satisfy judicial requirements. 4- If the Processing is necessary for the purpose of legitimate interest of the Controller, without prejudice to the rights and interests of the Data Subject, and provided that no Sensitive Data is to be processed.",
    unitType: "EXCEPTION",
    legalWeight: "BINDING",
    topicTags: ["consent-exceptions", "consent"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "EXCEPTION_TO", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_7",
    unitLabel: "Article 7",
    title: "Consent not a condition for service",
    text:
      "The consent referred to in paragraph (1) of Article (5) of this Law may not form a condition of providing a service or a benefit, unless such service or benefit is directly related to the Processing of Personal Data for which the consent is given.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["consent"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_8",
    unitLabel: "Article 8",
    title: "Selection of Processors",
    text:
      "Subject to the provisions of this Law and the Regulations regarding the Disclosure of Personal Data, the Controller shall only select Processors providing the necessary guarantees to implement the provisions of this Law and the Regulations. The Controller shall also monitor the compliance of said Processors. This shall not prejudice the Controller's responsibilities towards the Data Subject or the Competent Authority. The Regulations shall set out the provisions necessary in this regard, including provisions related to any subsequent contracts conducted by the Processor.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["processor-obligations"],
    dependencies: [
      { toUnitKey: "PDPL_ART_15", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_9",
    unitLabel: "Article 9",
    title: "Limits on the right to access",
    text:
      "The Controller may set time frames for exercising the right to access Personal Data stated in Paragraph (2) of Article (4) herein as stipulated in the Regulations. The Controller may limit the exercise of this right: a) If this is necessary to protect the Data Subject or other parties from any harm. b) If the Controller is a Public Entity and the restriction is required for security purposes, required by another law, or required to fulfill judicial requirements. The Controller shall prevent the Data Subject from accessing Personal Data in any of the situations stated in Paragraphs (1, 2, 3, 4, 5) and (6) of Article (16) herein.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["access-rights", "data-subject-rights"],
    dependencies: [
      { toUnitKey: "PDPL_ART_4", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "PDPL_ART_16", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_10",
    unitLabel: "Article 10",
    title: "Direct collection and purpose limitation",
    text:
      "The Controller may only collect Personal Data directly from the Data Subject and may only process Personal Data for the purposes for which they have been collected. However, the Controller may collect Personal Data from a source other than the Data Subject and may process Personal Data for purposes other than the ones for which they have been collected in the following situations: 1- The Data Subject gives their consent in accordance with the provisions of this Law. 2- Personal Data is publicly available or was collected from a publicly available source. 3- The Controller is a Public Entity and the Collection or Processing is required for public interest or security purposes, or to implement another law, or to fulfill judicial requirements. 4- Complying with this may harm the Data Subject or affect their vital interests. 5- Personal Data Collection or Processing is necessary to protect public health, public safety, or to protect the life or health of specific individuals. 6- Personal Data is not to be recorded or stored in a form that makes it possible to directly or indirectly identify the Data Subject. 7- Personal Data Collection is necessary to achieve legitimate interests of the Controller, without prejudice to the rights and interests of the Data Subject, and provided that no Sensitive Data is to be processed.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["collection-purpose-limitation"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_11",
    unitLabel: "Article 11",
    title: "Collection quality and minimization",
    text:
      "1- The purpose for which Personal Data is collected shall be directly related to the Controller's purposes, and shall not contravene any legal provisions. 2- The methods and means of Personal Data Collection shall not conflict with any legal provisions, shall be appropriate for the circumstances of the Data Subject, shall be direct, clear and secure, and shall not involve any deception, misleading or extortion. 3- The content of the Personal Data shall be appropriate and limited to the minimum amount necessary to achieve the purpose of the Collection. 4- If the Personal Data collected is no longer necessary for the purpose for which it has been collected, the Controller shall, without undue delay, cease their Collection and destroy previously collected Personal Data.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-minimization", "collection-purpose-limitation"],
    dependencies: [
      { toUnitKey: "PDPL_ART_10", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_12",
    unitLabel: "Article 12",
    title: "Privacy policy",
    text:
      "The Controller shall use a privacy policy and make it available to Data Subjects for their information prior to collecting their Personal Data. The policy shall specify the purpose of Collection, Personal Data to be collected, the means used for Collection, Processing, storage and Destruction, and information about the Data Subject rights and how to exercise such rights.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["privacy-policy", "transparency-notice"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_13",
    unitLabel: "Article 13",
    title: "Notice at collection",
    text:
      "When collecting Personal Data directly from the Data Subject, the Controller shall take appropriate measures to inform the Data Subject of the following upon Collection: 1- The legal basis for collecting their Personal Data. 2- The purpose of the Collection, specifying the Personal Data whose Collection is mandatory and that whose Collection is optional. The Data Subject shall be informed that the Personal Data will not be subsequently processed in a manner inconsistent with the Collection purpose or in cases other than those stated in Article (10) of this Law. 3- Unless the Collection is for security purposes, the identity of the person collecting the Personal Data and the address of its representative, if necessary. 4- The entities to which the Personal Data will be disclosed, their capacity, and whether the Personal Data will be transferred, disclosed or processed outside the Kingdom. 5- The potential consequences and risks that may result from not collecting the Personal Data. 6- The rights of the Data Subject pursuant to Article (4) herein. 7- Such other elements as set out in the Regulations based on the nature of the activity done by the Controller.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["transparency-notice"],
    dependencies: [
      { toUnitKey: "PDPL_ART_10", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "PDPL_ART_4", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_14",
    unitLabel: "Article 14",
    title: "Accuracy of Personal Data",
    text:
      "The Controller may not process Personal Data without taking sufficient steps to verify the Personal Data accuracy, completeness, timeliness and relevance to the purpose for which it is collected in accordance with the provisions of the Law.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-accuracy"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_15",
    unitLabel: "Article 15",
    title: "Disclosure of Personal Data",
    text:
      "The Controller may not Disclose Personal Data except in the following situations: 1- Data Subject consents to the Disclosure in accordance with the provisions of the Law. 2- Personal Data has been collected from a publicly available source. 3- The entity requesting Disclosure is a Public Entity, and the Collection or Processing of the Personal Data is required for public interest or security purposes, or to implement another law, to fulfill judicial requirements. 4- The Disclosure is necessary to protect public health, public safety, or to protect the lives or health of specific individuals. 5- The Disclosure will only involve subsequent Processing in a form that makes it impossible to directly or indirectly identify the Data Subject. 6- The Disclosure is necessary to achieve legitimate interests of the Controller, without prejudice to the rights and interests of the Data Subject, and provided that no Sensitive Data is to be processed.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["disclosure"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_16",
    unitLabel: "Article 16",
    title: "Restrictions on Disclosure",
    text:
      "The Controller shall not disclose Personal Data in the situations stated in Paragraphs (1, 2, 5) and (6) of Article (15) if the Disclosure: 1- Represents a threat to security, harms the reputation of the Kingdom, or conflicts with the interests of the Kingdom. 2- Affects the Kingdom's relations with any other state. 3- Prevents the detection of a crime, affects the rights of an accused to a fair trial, or affects the integrity of existing criminal procedures. 4- Compromises the safety of an individual. 5- Results in violating the privacy of an individual other than the Data Subject, as set out in the Regulations. 6- Conflicts with the interests of a person that fully or partially lacks legal capacity. 7- Violates legally established professional obligations. 8- Involves a violation of an obligation, procedure, or judicial decision. 9- Exposes the identity of a confidential source of information in a manner detrimental to the public interest.",
    unitType: "EXCEPTION",
    legalWeight: "BINDING",
    topicTags: ["disclosure-restrictions", "disclosure"],
    dependencies: [
      { toUnitKey: "PDPL_ART_15", relation: "EXCEPTION_TO", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_17",
    unitLabel: "Article 17",
    title: "Notification of correction",
    text:
      "If Personal Data is corrected, completed or updated, the Controller shall notify such amendment to all the other entities to which such Personal Data has been transferred and make the amendment available to such entities. The Regulations shall set out the time frames for correction and updating of Personal Data, types of correction, and the procedures required to avoid the consequences of Processing incorrect, inaccurate or outdated Personal Data.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-accuracy"],
    dependencies: [
      { toUnitKey: "PDPL_ART_14", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_18",
    unitLabel: "Article 18",
    title: "Retention and destruction",
    text:
      "The Controller shall, without undue delay, Destroy the Personal Data when no longer necessary for the purpose for which they were collected. However, the Controller may retain data after the purpose of the Collection ceases to exist, provided that it does not contain anything that may lead to specifically identifying the Data Subject. In the following cases, the Controller shall retain the Personal Data after the purpose of the Collection ceases to exist: a) If there is a legal basis for retaining the Personal Data for a specific period, in which case the Personal Data shall be destroyed upon the lapse of that period or when the purpose of the Collection is satisfied, whichever longer. b) If the Personal Data is closely related to a case under consideration before a judicial authority and the retention is required for that purpose, in which case the Personal Data shall be destroyed once the judicial procedures are concluded.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["retention", "destruction"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_19",
    unitLabel: "Article 19",
    title: "Security safeguards",
    text:
      "The Controller shall implement all the necessary organizational, administrative and technical measures to protect Personal Data, including during the Transfer of Personal Data, in accordance with the provisions and controls set out in the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["security-safeguards"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_20",
    unitLabel: "Article 20",
    title: "Breach notification",
    text:
      "The Controller shall notify the Competent Authority upon knowing of any breach, damage, or illegal access to personal data, in accordance with the Regulations. The Controller shall notify the Data Subject of any breach, damage or illegal access to their Personal Data that would cause damage to their data or cause prejudice to their rights and interests, in accordance with the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["breach-notification"],
    dependencies: [
      { toUnitKey: "PDPL_ART_19", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_21",
    unitLabel: "Article 21",
    title: "Responding to Data Subject requests",
    text:
      "The Controller shall respond to the requests of the Data Subject pertaining to their rights under this Law within such period and in such method as set out in the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-subject-rights"],
    dependencies: [
      { toUnitKey: "PDPL_ART_4", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_22",
    unitLabel: "Article 22",
    title: "Impact assessment",
    text:
      "The Controller shall conduct an impact assessment of Personal Data Processing in relation to any product or service, based on the nature of the activity carried out by the Controller, in accordance with the relevant provisions of the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["impact-assessment"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_23",
    unitLabel: "Article 23",
    title: "Health Data",
    text:
      "Without prejudice to this Law, the Regulations shall set out additional controls and procedures for the Processing of Health Data in a manner that ensures the privacy of the Data Subject and protects their rights under this Law. Such additional controls shall include: 1- Restricting the right to access Health Data, including medical files, to the minimum number of employees or workers and only to the extent necessary to provide the required Health Services. 2- Restricting Health Data Processing procedures and operations to the minimum extent possible of employees and workers as necessary to provide Health Services or offer health insurance programs.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["health-data"],
    dependencies: [
      { toUnitKey: "PDPL_ART_1", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_24",
    unitLabel: "Article 24",
    title: "Credit Data",
    text:
      "Without prejudice to this Law, the Regulations shall set out additional controls and procedures for the Processing of Credit Data in a manner that ensures the privacy of the Data Subject and protects their rights under this Law and the Credit Information Law. Such controls shall include: 1- Implementing appropriate measures to verify that the Data Subject has given their explicit consent to the Collection of the Personal Data, changing the purpose of the Collection, or Disclosure or Publishing of the Personal Data in accordance with this Law and the Credit Information Law. 2- Requiring that the Data Subject be notified when a request for Disclosure of their Credit Data is received from any entity.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["credit-data"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_25",
    unitLabel: "Article 25",
    title: "Advertising and awareness-raising materials",
    text:
      "With the exception of the awareness-raising materials sent by Public Entities, Controller may not use personal means of communication, including the post and email, of the Data Subject to send advertising or awareness-raising materials, unless: 1- Obtaining the prior consent of the targeted recipient for such materials. 2- The sender of the material shall provide a clear mechanism, as set out in the Regulations, that enables the targeted recipient to request stopping receiving such materials if they so. 3- The Regulations shall set out the provisions concerning the aforementioned advertising and awareness-raising materials, as well as the conditions and situations concerning the consent of the recipient to receive aforementioned materials.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["advertising", "direct-marketing", "consent", "opt-out"],
    dependencies: [
      { toUnitKey: "PDPL_ART_26", relation: "RELATED_TO", origin: "SEMANTIC" },
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_26",
    unitLabel: "Article 26",
    title: "Marketing",
    text:
      "With the exception of Sensitive Data, Personal Data may be processed for marketing purposes, if it is collected directly from the Data Subject and their consent is given in accordance with the provisions of Law; the Regulations shall set out the controls in such regard.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["direct-marketing", "consent"],
    dependencies: [
      { toUnitKey: "PDPL_ART_25", relation: "RELATED_TO", origin: "SEMANTIC" },
      { toUnitKey: "PDPL_ART_5", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_27",
    unitLabel: "Article 27",
    title: "Research and statistical purposes",
    text:
      "Personal data may be collected or processed for scientific, research, or statistical purposes without the consent of the Data Subject in the following situations: 1- If it does not specifically identify the Data Subject. 2- If evidence of the Data Subject's identity will be destroyed during the Processing and prior to Disclosure of such data to any other entity, if it is not Sensitive Data. 3- If personal data is collected or processed for these purposes is required by another law or in implementation of a previous agreement to which the Data Subject is a party. The Regulations shall set out the controls required by the provisions of this Article.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["research-statistics", "consent-exceptions"],
    dependencies: [
      { toUnitKey: "PDPL_ART_5", relation: "EXCEPTION_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_28",
    unitLabel: "Article 28",
    title: "Copying official documents",
    text:
      "It is not permissible to copy official documents where Data Subjects are identifiable, except where it is required by law, or when a competent public authority requests copying such documents pursuant to the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["official-documents"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_29",
    unitLabel: "Article 29",
    title: "Transfer or disclosure outside the Kingdom",
    text:
      "Subject to the provisions of Paragraph (2) of this Article, a Controller may Transfer Personal Data outside the Kingdom or disclose it to a party outside the Kingdom in order to achieve any of the following purposes: a) performing an obligation under an agreement to which the Kingdom is a party; b) serving the interests of the Kingdom; c) performance of an obligation to which the Data Subject is a party; d) other purposes set out in the Regulations. The conditions that must be met are: a) the Transfer or Disclosure shall not cause any prejudice to national security or the vital interests of the Kingdom; b) there is an adequate level of protection for Personal Data outside the Kingdom, at least equivalent to the level guaranteed by the Law; c) the Transfer or Disclosure shall be limited to the minimum amount of Personal Data needed. Paragraph (2) shall not apply to cases of extreme necessity to preserve the life or vital interests of the Data Subject or to prevent, examine or treat disease.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["cross-border-transfer", "disclosure"],
    dependencies: [
      { toUnitKey: "PDPL_ART_1", relation: "DEPENDS_ON", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_30",
    unitLabel: "Article 30",
    title: "Competent Authority supervision",
    text:
      "Without prejudice to the provisions of this Law and the powers of the Saudi Central Bank, the Competent Authority shall be the entity in charge of overseeing the implementation of this Law and the Regulations. The Regulations shall identify the situations where the Controller shall appoint one or more personal data protection officer(s). The Controller shall cooperate with the Competent Authority. The Competent Authority may request necessary documents or information, request the cooperation of any other party, specify appropriate monitoring tools including a national register of Controllers, provide Personal Data protection services and collect a fee, and delegate some of its supervisory or enforcement duties to other authorities.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_31",
    unitLabel: "Article 31",
    title: "Records of processing activities",
    text:
      "Without prejudice to Article (18) herein, the Controller shall maintain records, for such a period as required under the Regulations, of the Personal Data Processing activities, based on the nature of the activity carried out by the Controller. Such records are to be available whenever requested by the Competent Authority. The records shall contain at minimum: 1- Contact details of the Controller. 2- The purpose of the Personal Data Processing. 3- Description of the categories of Personal Data Subjects. 4- Any other entity to which Personal Data has been, or will be, disclosed. 5- Whether the Personal Data has been or will be transferred outside the Kingdom or disclosed to an entity outside the Kingdom. 6- The expected period for which Personal Data shall be retained.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["records-of-processing"],
    dependencies: [
      { toUnitKey: "PDPL_ART_18", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_32",
    unitLabel: "Article 32",
    title: "Repealed",
    text: "Repealed.",
    unitType: "ARTICLE",
    legalWeight: "CONTEXT_ONLY",
    topicTags: [],
    lifecycleStatus: "REPEALED",
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_33",
    unitLabel: "Article 33",
    title: "Licensing and accreditation",
    text:
      "The Competent Authority shall set the requirements for practicing commercial, professional or non-profit activities related to Personal Data protection in the Kingdom. The Competent Authority may grant licenses to entities that issue accreditation certificates to Controllers and Processors, and may grant licenses to entities that conduct audits or checks of Personal Data Processing activities. The Competent Authority shall specify the appropriate tools and mechanisms to monitor compliance of Controllers and Processors outside the Kingdom in regard with their obligations when Processing personal data related to individuals residing in the Kingdom, and shall define procedures to enforce the Law and the Regulations outside the Kingdom.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_34",
    unitLabel: "Article 34",
    title: "Complaints",
    text:
      "A Data Subject may submit to the Competent Authority any complaint that may arise out of the implementation of this Law and the Regulations. The Regulations shall set out the rules for processing the complaints that may arise from implementing this Law and the Regulations.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["data-subject-rights", "enforcement"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_35",
    unitLabel: "Article 35",
    title: "Penalty for disclosing Sensitive Data",
    text:
      "Without prejudice to any harsher penalty stipulated in another law, any individual who discloses or publishes Sensitive Data, in violation of the provisions of the Law, with the intention of harming the Data Subject or achieving a personal benefit shall be punished with imprisonment for a period not exceeding (two years), or a fine not exceeding (three million) Riyals, or both. The Public Prosecution is responsible for investigating and prosecuting before the competent court. The competent court may double the fine penalty in the case of recidivism, even if it results in exceeding its maximum limit, provided that it does not exceed double this limit.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"],
    dependencies: [
      { toUnitKey: "PDPL_ART_15", relation: "PENALTY_FOR", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_36",
    unitLabel: "Article 36",
    title: "General penalties",
    text:
      "In cases that are not covered in Article (35) herein and without prejudice to any harsher penalty stipulated in another law, a warning or a fine not exceeding (five million) Riyals shall be imposed on every person with a special natural or legal capacity who violates any of the provisions of the Law or the Regulations. The fine penalty may be doubled in the event of a repeat violation. A committee (or more) shall be formed by a decision of the president of the Competent Authority to examine violations and issue warnings or impose fines, considering the type of violation, its seriousness and impact. Anyone against whom a decision has been issued has the right to appeal before the competent court.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"],
    dependencies: [
      { toUnitKey: "PDPL_ART_35", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_37",
    unitLabel: "Article 37",
    title: "Inspection and control powers",
    text:
      "Employees and workers appointed by a decision of the president of the Competent Authority shall have the powers to control and inspect the violations stated in this Law or the Regulations. They may seek assistance from criminal investigations authorities or other competent authorities to carry out their duties concerning control and inspection. The Competent Authority has the right to seize the means or tools used in committing the violation until a decision is made on it.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["enforcement", "supervision"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_38",
    unitLabel: "Article 38",
    title: "Confiscation and publication of judgment",
    text:
      "Without prejudice to the rights of bona fide third parties, the competent court may order the confiscation of funds obtained as a result of committing the violations stipulated in the Law. The competent court, or the committee referred to in paragraph (2) of Article (36), may include in their penalty judgment or decision a provision that a summary of such judgment or decision shall be published at the expense of the violator in one (or more) local newspapers distributed in their area of residence, or using any other proper means. This is based on the type, seriousness and impact of the violation; provided that the publishing shall be after the judgment becomes final.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["penalties", "enforcement"],
    dependencies: [
      { toUnitKey: "PDPL_ART_36", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_39",
    unitLabel: "Article 39",
    title: "Public Entity employee discipline",
    text:
      "Without prejudice to the provisions of Article (35) and Paragraph (1) of Article (36) of this Law, the Public Entity shall discipline any of its employees who violate any of the provisions of this Law and Regulations, in accordance with the disciplinary provisions and procedures prescribed by law.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["enforcement"],
    dependencies: [
      { toUnitKey: "PDPL_ART_35", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "PDPL_ART_36", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
    ],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_40",
    unitLabel: "Article 40",
    title: "Compensation",
    text:
      "Without prejudice to the penalties stated in this Law, any individual that suffers a damage as a result of any of the violations stated in this Law or the Regulations may apply to a competent court for proportionate compensation for the material or moral damage.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["compensation", "data-subject-rights"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_41",
    unitLabel: "Article 41",
    title: "Confidentiality duty",
    text:
      "Any person that engages in the Processing of Personal Data shall protect the confidentiality of the Personal Data even after the end of such person's occupational or contractual relationship.",
    unitType: "ARTICLE",
    legalWeight: "BINDING",
    topicTags: ["confidentiality-duty", "security-safeguards"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_42",
    unitLabel: "Article 42",
    title: "Issuance of the Regulations",
    text:
      "The president of the Competent Authority shall issue the Regulations within a period not exceeding (seven hundred and twenty) days commencing on the date of publishing the Law, provided that the president must coordinate before issuing the Law with: Ministry of Communications and Information Technology, Ministry of Foreign Affairs, Communications, Space & Technology Commission, Digital Government Authority, National Cybersecurity Authority, Saudi Health Council, and Saudi Central Bank, each in its own jurisdiction.",
    unitType: "ARTICLE",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope"],
    dependencies: [],
  },
  {
    sourceKey: "sa-pdpl-full",
    unitKey: "PDPL_ART_43",
    unitLabel: "Article 43",
    title: "Entry into force",
    text:
      "This Law shall come into force after (seven hundred and twenty) days commencing on the date of its publication in the Official Gazette.",
    unitType: "ARTICLE",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope"],
    dependencies: [],
  },
];

export const PDPL_DRAFT: IngestionDocumentDraftInput = {
  sourceKey: "sa-pdpl-full",
  name: "Personal Data Protection Law",
  jurisdiction: "Saudi Arabia",
  publisher: "Saudi Data & AI Authority (SDAIA)",
  version: "V2 — amended by Royal Decree M/148 (27/03/2023)",
  effectiveDate: "2023-04-23",
  sourceUrl:
    "https://sdaia.gov.sa/en/SDAIA/about/Documents/Personal%20Data%20English%20V2-23April2023-%20Reviewed-.pdf",
  fileHash: PDPL_FILE_HASH,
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
      "English PDF transcribed faithfully; Arabic text governs. Text pending human verification before approval.",
    profileNotes:
      "All 43 articles. Structure machine-checked. Article 32 is Repealed. Text must be verified against the source PDF before any unit is APPROVED.",
  },
  units,
};
