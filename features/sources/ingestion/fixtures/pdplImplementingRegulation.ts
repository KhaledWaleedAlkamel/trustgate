// Implementing Regulation of the PDPL ingestion fixture — all 38 articles.
//
// Provenance:
// source_documents/external/ksa/pdpl-implementing-regulation/ImplementingRegulationPersonalDataProtectionLaw.pdf
// (SDAIA — Saudi Data & AI Authority; the executive Regulation that implements
// the Personal Data Protection Law, Royal Decree M/19 as amended by M/148).
// SHA-256 below. The Arabic version is the governing text.
//
// Article-based (like PDPL / ECL): the article is the citable unit. Companion to
// the PDPL itself (sourceKey "sa-pdpl-full"); cross-references to "the Law" are
// kept in the article text but not persisted as edges (cross-doc edges are
// resolved separately). Intra-Regulation references ("Article X of this
// Regulation") ARE captured as edges.
//
// Status: DRAFT. Structure machine-checked; text is a faithful transcription
// pending human verification before approval (retrieval/citation eligibility
// only, not legal sign-off).

import type {
  IngestionDocumentDraftInput,
  SourceUnitDraftInput,
} from "../contract";

export const PDPL_IR_FILE_HASH =
  "fccdb1d9f0f07ab74e6dc5a4dda84c951a43d1a11fe19dd467324617594b2a14";

const SK = "sa-pdpl-ir-full";

const units: SourceUnitDraftInput[] = [
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_1", unitLabel: "Article 1",
    title: "Definitions",
    text: "The terms and phrases used in this Regulation shall have the meanings assigned to them in Article (1) of the Personal Data Protection Law (Royal Decree No. M/19 dated 9/2/1443H, amended by Royal Decree No. M/148 dated 5/9/1444H). In addition: Regulation: the Implementing Regulation of the Law. Direct Marketing: communicating with the Data Subject by any direct physical or electronic means to direct marketing material, including advertisements or promotions. Personal Data Breach: any incident leading to the Disclosure, Destruction, or unauthorized access to Personal Data, whether intentional or accidental, automated or manual. Vital Interest: any interest necessary to preserve the life of a Data Subject. Actual Interest: any moral or material interest of the Data Subject directly linked to the purpose of Processing, where Processing is necessary to achieve it. Legitimate Interest: a necessary interest of the Controller requiring Processing for a specific purpose, provided it does not adversely affect the rights and interests of the data subject. Pseudonymisation: converting the main identifiers of the Data Subject into codes that make direct identification difficult without additional data kept separately. Anonymization: removal of direct and indirect identifiers in a way that permanently makes identification impossible. Explicit Consent: direct and explicit consent given in any form that clearly indicates the Data Subject's acceptance of the Processing and whose obtention can be proven.",
    unitType: "DEFINITIONS", legalWeight: "CONTEXT_ONLY",
    topicTags: ["definitions"], isGlobalContext: true, dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_2", unitLabel: "Article 2",
    title: "Personal or family use",
    text: "The provisions of the Law and its Regulations shall not apply to an individual Processing Personal Data for purposes not exceeding personal or family use, meaning Processing within their family or limited social circle as part of a social or family activity. The following shall not be considered personal or family use: an individual publishing Personal Data to the public or disclosing it to any person outside that scope; or using Personal Data for professional, commercial, or non-profit purposes.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["scope"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_3", unitLabel: "Article 3",
    title: "General provisions for Data Subject Rights",
    text: "Upon receiving a request from the Data Subject regarding their rights under the Law, the Controller shall: act on the request within a period not exceeding (30) days, extendable by a further (30) days where implementation requires disproportionate effort or there are multiple requests, with prior notice of the delay and its reasons; take technical, administrative, and organizational measures for prompt response; verify the identity of the requester before executing the request; and document and keep record of all requests, including oral requests. The Controller may refuse to act on a request that is repetitive, manifestly unfounded, or requires disproportionate efforts, notifying the Data Subject of the reason. Where the Data Subject fully or partially lacks legal capacity, their legal guardian shall exercise the rights on their behalf.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_4", unitLabel: "Article 4",
    title: "Right to be informed",
    text: "If Personal Data is collected directly from the Data Subject, the Controller shall, before or when collecting, inform them of: the Controller's identity and contact details; the contact details of the data protection officer where applicable; the legal basis and a specific, clear, and explicit purpose for collecting and Processing; the storage period or the criteria to determine it; an explanation of the Data Subject's rights and how to exercise them; how to withdraw consent; and whether collection or Processing is mandatory or optional. This does not apply if the information is already available to the Data Subject or where providing it conflicts with existing laws in the Kingdom. If Personal Data is collected from a party other than the Data Subject, the Controller shall, without undue delay and within (30) days, provide the same information plus the categories of data being processed and the source. Controllers whose activities require continuous or large-scale Processing of individuals lacking legal capacity, continuous monitoring, new technologies, or automated decision-making shall also inform the Data Subject of the means and methods of collecting and Processing Sensitive Data, the measures taken to protect Personal Data, and whether decisions will be made based solely on automated Processing. When engaging in additional Processing for a purpose other than the one for which the data was collected, the Controller shall provide the necessary information before conducting such Processing.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["transparency-notice", "data-subject-rights", "automated-decision-making"],
    dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_5", unitLabel: "Article 5",
    title: "Right of access to Personal Data",
    text: "Without prejudice to Articles (9) and (16) of the Law, the Data Subject shall have the right to access their Personal Data held by the Controller, subject to the following: exercising the right shall not adversely affect the rights of others, such as intellectual property rights or trade secrets; and access shall be at the request of the Data Subject, or via a channel provided by the Controller allowing direct access without the need to make a request. When granting access, the Controller shall ensure that no Personal Data identifying another individual is disclosed.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["access-rights", "data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_6", unitLabel: "Article 6",
    title: "Right to Request Access to Personal Data",
    text: "Subject to Article (4) of the Law, the Data Subject shall have the right to request a copy of their Personal Data in a readable and clear format, subject to the following: exercising the right shall not adversely affect the rights of others, such as intellectual property rights or trade secrets; Personal Data shall be provided in a commonly used electronic format, and the Data Subject may request a printed hard copy if feasible; and when granting access, the Controller shall ensure it does not disclose Personal Data identifying another individual.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["access-rights", "data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_7", unitLabel: "Article 7",
    title: "Right to Request Correction of Personal Data",
    text: "The Data Subject shall have the right to obtain from the Controller a restriction of Processing when the accuracy of the Personal Data is contested, for a period enabling the Controller to verify accuracy; this restriction shall not apply if providing such data contravenes the Law and this Regulation. The Controller may request supporting documents or evidence to verify, update, correct, or complete the Personal Data, provided such documents are destroyed once verification is complete. Upon correcting Personal Data, the Controller shall notify, without undue delay, the parties to whom the Personal Data was previously disclosed.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-accuracy", "data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_8", unitLabel: "Article 8",
    title: "Right to Request Destruction of Personal Data",
    text: "The Controller shall destroy Personal Data in any of the following cases: upon the Data Subject's request; if the data is no longer necessary to achieve the purpose for which it was collected; if the Data Subject withdraws consent and consent is the sole legal basis; or if the Controller becomes aware that the data was unlawfully processed. When destroying, the Controller shall: notify other parties to whom it disclosed the data and request their Destruction; notify the individuals to whom the data was disclosed and request their Destruction; and destroy all copies stored in its systems, including backups, in accordance with relevant regulatory requirements. This does not prejudice the requirements of Article (18) of the Law or the legal requirements established by the relevant Competent Authorities.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["destruction", "data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_9", unitLabel: "Article 9",
    title: "Anonymisation",
    text: "When a Controller anonymizes the Personal Data of a Data Subject, it shall: ensure that re-identification of the Data Subject is impossible after Anonymisation; evaluate the impact, including the possibility of re-identifying the Data Subject, in the circumstances specified in paragraph (1) of Article (25) of this Regulation; take the necessary organizational, administrative, and technical measures to avoid risks, accounting for technological developments and methods of Anonymisation, and update those methods; and evaluate the effectiveness of the applied techniques and make necessary adjustments to ensure re-identification is impossible. Anonymized data shall no longer be considered Personal Data.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["anonymization", "data-minimization"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_25", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_10", unitLabel: "Article 10",
    title: "Means of Communication",
    text: "The Controller is required to provide appropriate means to process requests related to Data Subject rights as stipulated in the Law. The Data Subject shall have the choice to use one or more of the following means according to their preference, considering options made available by the Controller: e-mail; text messages; the national address; communication via electronic applications; or any other lawful communication means provided by the Controller for this purpose.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-subject-rights"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_11", unitLabel: "Article 11",
    title: "Consent",
    text: "The Controller shall obtain the Data Subject's consent to Process their data in any appropriate form or means, including written, verbal, or electronic, subject to: consent shall be given freely and not obtained through misleading methods, and shall comply with Article (7) of the Law; Processing purposes shall be clear, specific, and explained to the Data Subject before or at the time of requesting consent; consent shall be given by a person with full legal capacity; consent shall be documented through means allowing future verification, such as registers recording consent, time, and means of Consent; and a separate consent shall be obtained for each Processing purpose. The Data Subject's consent shall be explicit when the Processing involves Sensitive Data, involves Credit Data, or when decisions are made solely based on automated Processing of Personal Data.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consent", "automated-decision-making"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_12", unitLabel: "Article 12",
    title: "Consent withdrawal",
    text: "A Data Subject shall have the right to withdraw their consent for Processing their Personal Data at any time, and shall inform the Controller through any available means in accordance with Article (4) of this Regulation. Before requesting consent, the Controller shall establish procedures that allow withdrawal and ensure their implementation, making consent withdrawal as easy as or easier than obtaining it. Upon withdrawal, the Controller shall cease Processing without undue delay; withdrawal shall not affect the lawfulness of Processing based on consent before its withdrawal. When the Data Subject withdraws consent, the Controller shall notify those to whom the data was disclosed and request its Destruction. Consent withdrawal shall not affect Processing based on another legal basis.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consent", "opt-out"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_4", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_13", unitLabel: "Article 13",
    title: "Legal Guardian",
    text: "Considering applicable legal requirements, the legal guardian of a Data Subject that lacks full or partial legal capacity shall act in the best interests of the Data Subject and may: exercise the rights granted to the Data Subject under the Law and this Regulation; or consent to the Processing of the Data Subject's Personal Data in accordance with the Law and this Regulation. In addition to paragraph (1) of Article (11) of this Regulation, obtaining the consent of the legal guardian shall be conditioned upon taking appropriate measures to verify guardianship validity. Consent given by the legal guardian shall not cause harm to the interests of the Data Subject, and the Data Subject shall be allowed to exercise their rights when they reach legal capacity.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consent", "data-subject-rights"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_11", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_14", unitLabel: "Article 14",
    title: "Processing to serve Actual Interest of Data Subject",
    text: "When processing data to serve the Actual Interest of the Data Subject, the Controller shall retain evidence that such interest exists and that it is not possible to contact or communicate with the Data Subject.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consent-exceptions", "legitimate-interest"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_15", unitLabel: "Article 15",
    title: "Collecting Data from Third Parties",
    text: "Except as stated in paragraph (3) of Article (10) of the Law, when Processing Personal Data collected from sources other than the Data Subject directly, the Controller shall consider that Processing is necessary and proportionate to the specified purpose, and shall not affect the rights and interests of the Data Subject. When Processing in accordance with paragraph (2) of Article (10) of the Law, the Controller shall ensure that data collection from a publicly available source is lawful. When Processing in accordance with paragraph (6) of Article (10) of the Law, the Controller shall consider the provisions of Article (9) of this Regulation regarding Anonymisation.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["collection-purpose-limitation", "consent-exceptions"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_9", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_16", unitLabel: "Article 16",
    title: "Processing for Legitimate Interest",
    text: "Except Public Entities, a Controller may process Personal Data to achieve a Legitimate Interest provided that: the purpose shall not violate any laws in the Kingdom; the rights and interests of the Data Subject and the Legitimate Interest of the Controller shall be balanced so the Controller's interests do not affect the Data Subject's rights; Processing shall not include Sensitive Data; and Processing shall be within the reasonable expectations of the Data Subject. Legitimate interests include the Disclosure of fraud operations, the protection of network and information security, and other Legitimate Interests meeting these conditions. Before Processing for Legitimate Interests, the Controller shall conduct and document an assessment of the proposed Processing and its impact on Data Subjects' rights, including identifying the Processing and its purposes, the type of data and categories of Data Subjects; evaluating the purpose's legitimacy; verifying the necessity; evaluating potential harm to Data Subjects; and identifying measures to avoid risks per paragraph (2) of Article (25) of this Regulation. If the assessment indicates the Processing will violate any law or harm Data Subjects, the Controller shall modify the Processing and conduct a new assessment, or rely on another legal basis.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["legitimate-interest", "consent-exceptions", "impact-assessment"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_25", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_17", unitLabel: "Article 17",
    title: "Processor selection",
    text: "The Controller shall ensure that any Processor selected provides sufficient guarantees to protect Personal Data, and that the agreement with the Processor includes: the purpose of the Processing; categories of Personal Data being processed; duration of the Processing; the Processor's commitment to notify the Controller without undue delay of a Personal Data Breach; clarification of whether the Processor is subject to Regulations in other countries; not requiring the Data Subject's prior consent for mandatory Disclosure under applicable laws, provided the Processor notifies the Controller; and identification of any subcontractors. The Controller shall issue clear instructions to the Processor, who shall notify the Controller in writing of any violation of instructions or applicable laws. The Controller is responsible to periodically assess the Processor's compliance and may appoint an independent third party to do so. If the Processor violates the Controller's instructions or the agreement, the Processor shall be considered a Controller and held directly accountable. Before entering subsequent contracts with sub-Processors, the Processor shall take sufficient guarantees, choose only compliant sub-Processors, and obtain prior acceptance from the Controller.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["processor-obligations", "third-party-cybersecurity"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_24", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_18", unitLabel: "Article 18",
    title: "Processing data for a purpose other than the one for which it was collected",
    text: "When the Controller Processes Personal Data for a purpose other than the one for which it was initially collected as provided in Article (10) of the Law, it shall: define clearly and specifically the Processing purposes; document the procedures to fix the scope of data to be processed, including the use of data maps linking each processed data to each Processing purpose; and take measures to ensure data is collected respecting the data minimization principle. Except for cases in paragraph (3) of Article (10) of the Law, when Processing for a purpose other than the one initially collected as provided in paragraphs (1), (2), (4), (5), and (6) of Article (10) of the Law, the Controller shall define and accurately refer to the purpose in the records of Processing activities, limit Collection and Processing to the minimum necessary, and identify the type of Personal Data to be processed and the necessary measures to process it appropriately.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["collection-purpose-limitation", "data-minimization"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_19", unitLabel: "Article 19",
    title: "Data Minimisation",
    text: "The Controller shall collect only the minimum amount of Personal Data necessary to achieve the purpose of the Processing, and shall ensure: collecting only the necessary Personal Data directly related to the purpose, determined using appropriate means including data maps that link each collected data to each objective; and providing necessary care to achieve the purpose without collecting unnecessary Personal Data. The Controller shall retain the minimal Personal Data necessary to achieve the purpose of the Processing.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-minimization", "collection-purpose-limitation"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_20", unitLabel: "Article 20",
    title: "Disclosure of Personal Data",
    text: "Disclosure of data collected from publicly available sources under paragraph (2) of Article (15) of the Law is allowed provided such data has not been made available to the public in violation of the Law and its Regulations. Except for the circumstances in paragraphs (3) and (4) of Article (15) of the Law, the Controller shall consider when disclosing: the Disclosure request is closely related to a specific and clear purpose; necessary care to protect the privacy of the Data Subject or any other individual; and Disclosure is limited to the minimum necessary. When disclosing to a public authority for security purposes, to fulfil another law, judicial requirements, or to protect public health or safety or the life of individuals, the Controller shall document the request and accurately identify the data required. Except as provided in paragraphs (3) and (4) of Article (15) of the Law, when disclosing data related to another person who is not the Data Subject, the Controller shall take necessary care, including in each case balancing the rights of the Data Subject and the other person, and wherever possible pseudonymisation. When disclosing to achieve a Legitimate Interest, the Controller shall comply with Article (16) of this Regulation. The Controller shall include Disclosure operations in the records of Processing activities, documenting dates, methods, and purposes.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["disclosure", "disclosure-restrictions", "pseudonymisation"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_16", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_21", unitLabel: "Article 21",
    title: "Controls for Processing Personal Data for Public Interest Purposes",
    text: "When a Public Entity collects Personal Data not directly from the Data Subject, processes it for a purpose other than the one for which it was initially collected, or requests Disclosure to achieve a public interest, it shall: ensure this is necessary to achieve a clearly defined public interest; the public interest relates to the Public Entity's mandate as specified in the regulation; take suitable measures to limit damage, including administrative and technical controls ensuring its agents comply with Article (41) of the Law; record those operations in the records of Processing activities; and collect and process the minimum necessary Personal Data.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["consent-exceptions", "disclosure", "collection-purpose-limitation"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_22", unitLabel: "Article 22",
    title: "Correction of Personal Data",
    text: "The types of correction referred to in paragraph (2) of Article (17) of the Law include correcting data that is incorrect, completing data that is incomplete, or updating data that is outdated. When correcting, the Controller shall: ensure accuracy and integrity by examining supporting documents if necessary; notify without delay the parties to whom the data was previously disclosed; notify the Data Subject when correction is complete; and document all updates. If the Controller identifies that Personal Data is inaccurate or incomplete and may cause harm, it shall suspend Processing until corrected. The Controller shall take appropriate organizational, administrative, and technical measures to avoid the impact of Processing inaccurate data, including developing internal policies enabling correction requests, and periodic review of the accuracy and timeliness of Personal Data.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-accuracy", "data-subject-rights"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_7", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_23", unitLabel: "Article 23",
    title: "Information Security",
    text: "The Controller shall take the necessary organizational, administrative, and technical measures to ensure Personal Data security and Data Subjects' privacy, and shall: implement necessary security and technical measures to limit security risks related to Personal Data breach; and adopt all relevant controls, standards, and rules issued by the National Cybersecurity Authority, or adopt recognized best practices and cybersecurity standards if the Controller is not obligated to follow the National Cybersecurity Authority's controls.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["security-safeguards", "cybersecurity-compliance"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_24", unitLabel: "Article 24",
    title: "Notification of Personal Data Breach",
    text: "The Controller shall notify the Competent Authority within a delay not exceeding (72) hours of becoming aware of the incident, if it potentially causes harm to the Personal Data, the Data Subject, or conflicts with their rights or interests. The notification shall include: a description of the breach incident, including time, date, circumstances, and when the Controller became aware; data categories and actual or approximate numbers of impacted Data Subjects and the type of Personal Data; a description of the risks, actual or potential impact, the actions and measures taken to prevent or limit the impact, and future measures to avoid recurrence; a statement of whether the Data Subject has been notified; and contact details of the Controller or its data protection officer. If the Controller cannot provide the information within 72 hours, it shall provide it as soon as possible with justifications. The Controller shall keep a copy of the reports and document corrective measures. These provisions do not prejudice obligations to report Personal Data Breaches under the National Cybersecurity Authority or any applicable laws. The Controller shall, without undue delay, notify the Data Subject of a breach if it may cause damage to their data or conflict with their rights, in simple and clear language, including a description of the breach, the potential risks and measures taken, the Controller's contact details, and any recommendations to help the Data Subject avoid the risks.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["breach-notification", "security-safeguards"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_23", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_25", unitLabel: "Article 25",
    title: "Impact Assessment",
    text: "The Controller shall prepare a written and documented assessment of the potential impacts and risks that may affect the Data Subject as a result of Personal Data Processing. An impact assessment shall be conducted when: Processing Sensitive Data; collecting, comparing, or linking two or more datasets from different sources; the activity includes large-scale and repetitive Processing of those lacking legal capacity, operations requiring constant monitoring, Processing based on newly adopted technologies, or automated decision-making; or providing a product or service likely to cause serious harm to Data Subjects' privacy. The impact assessment shall include at least: the purpose and legal basis; a description of the nature, types, and sources of data and any entities to whom it is disclosed; the scope and geographical scope; the Processing context and relationships between Data Subjects, Controller, and Processors; necessity and proportionality of the measures; the impact based on severity (material and moral) and the likelihood of negative impact (psychological, social, physical, or financial); measures to prevent or mitigate risks; and the suitability of planned measures. The Controller shall provide a copy to any Processor acting on its behalf. If the assessment indicates a Processing operation will harm Data Subjects' privacy, the Controller shall address the causes and re-conduct an impact assessment.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["impact-assessment", "automated-decision-making"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_26", unitLabel: "Article 26",
    title: "Processing Health Data",
    text: "The Controller shall take appropriate organizational, technical, and administrative measures to protect Health Data from any unauthorized use, misuse, use for purposes other than for which it was collected, or breach, and shall in particular: adopt and implement the requirements and controls issued by the Ministry of Health, the Saudi Health Council, the Saudi Central Bank, the Council of Health Insurance, and other related entities regulating Health Services and health insurance, specifying the tasks and responsibilities of employees of health care providers, health insurance companies, and claims management companies Processing Health Data; adopt the provisions of the Law and its Regulations into the Controller's internal policies; distribute tasks among employees to prevent overlapping specializations and account for different levels of access; document all stages of Health Data Processing and identify the person in charge for each stage; ensure the agreement between the Controller and Processors includes provisions obliging them to abide by these measures; and limit Health Data Processing to the minimum necessary to provide healthcare services and products or health insurance programs.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["health-data", "security-safeguards", "access-management"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_27", unitLabel: "Article 27",
    title: "Processing Credit Data",
    text: "Without prejudice to the Credit Information Law, the Controller shall take organizational, technical, and administrative measures to protect Credit Data from unauthorized use, misuse, access by unauthorized individuals, use for purposes other than for which it was collected, and Disclosure. The Controller shall: adopt and implement requirements and controls issued by the Saudi Central Bank and other relevant authorities defining the roles and responsibilities of employees of establishments providing credit information services and parties contracting with them to process Credit Data; and obtain Data Subject consent and notify them of any request to disclose their Credit Data in accordance with the Credit Information Law, while considering subparagraph (d) of paragraph (1) of Article (11) of the Regulation.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["credit-data", "consent", "disclosure"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_11", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_28", unitLabel: "Article 28",
    title: "Processing Data for Advertising or Awareness Purposes",
    text: "The Controller shall obtain Consent from a targeted recipient before sending advertising or awareness material in case of the absence of a prior interaction between the Controller and the targeted recipient. Conditions for obtaining the targeted recipient's consent for advertising or awareness materials shall be: consent shall be given freely, and no misleading methods shall be used to obtain it; the targeted recipient shall be enabled to specify the options related to advertising or awareness material subject to consent; and consent shall be documented in a manner allowing future verification. Without prejudice to the Telecommunication and Information Technology Act or any other related laws, before using communication methods to send advertising or awareness material, including via postal and electronic addresses, the Controller shall: clearly mention the sender's name without hiding their identity; provide a mechanism enabling the Data Subject to halt reception of advertising and awareness materials when desired, as simple and easy as obtaining consent; immediately halt sending upon request; ensure halting is free of charge; and keep material evidence of consent from the targeted recipient.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["advertising", "consent", "opt-out"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_11", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_29", unitLabel: "Article 29",
    title: "Direct Marketing",
    text: "Without prejudice to the Telecommunication and Information Technology Act or any other related laws, before Processing Personal Data for Direct Marketing purposes, the Controller shall: obtain consent from the Data Subject in accordance with Article (11) of this Regulation; and provide a mechanism enabling the Data Subject to halt the reception of marketing material whenever desired, as simple and easy as the procedure to obtain consent. When sending direct marketing material to a Data Subject, the identity of the sender shall be clearly disclosed. When the Data Subject withdraws their consent for Direct Marketing, the Controller shall halt without undue delay sending marketing material.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["direct-marketing", "consent", "opt-out"],
    dependencies: [
      { toUnitKey: "PDPL_IR_ART_11", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" },
      { toUnitKey: "PDPL_IR_ART_28", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_30", unitLabel: "Article 30",
    title: "Collection and Processing of Data for Scientific, Research, or Statistical Purposes",
    text: "When collecting or Processing Personal Data for scientific, research, or statistical purposes without the Data Subject's consent, the Controller shall: clearly and accurately specify the scientific, research, or statistical purposes in the records of Processing activities; take measures to ensure only the minimum Personal Data necessary is collected; pseudonymise the Personal Data being processed, provided those purposes can be fulfilled; and take measures to ensure the Processing does not have any negative impact on the rights and interests of the Data Subject.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["research-statistics", "consent-exceptions", "pseudonymisation", "data-minimization"],
    dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_31", unitLabel: "Article 31",
    title: "Photographing or Copying Official Documents that Reveal the Identity of Data Subjects",
    text: "Without prejudice to the relevant laws, the Controller shall refrain from photographing or copying official documents issued by Public Entities where Data Subjects are identifiable, except upon request from a public Competent Authority or to fulfil a legal requirement. The Controller shall provide the necessary protection for such documents and destroy them once the purpose for which they were obtained has ended, unless there is a legal requirement to keep them.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["official-documents", "disclosure-restrictions"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_32", unitLabel: "Article 32",
    title: "Data Protection Officer",
    text: "The Controller shall appoint one or more individuals responsible for the protection of Personal Data in any of the following cases: the Controller is a Public Entity providing services involving large-scale Processing of Personal Data; the Controller's primary activities are based on processing operations that by their nature require regular and systematic monitoring of Data Subjects; or the Controller's core activities are based on processing sensitive Personal Data. The data protection officer may be an executive, an employee, or an external contractor. The officer is responsible for monitoring implementation of the Law and its Regulations, overseeing the Controller's procedures, and receiving requests related to Personal Data, specifically: acting as the direct point of contact with the Competent Authority; supervising impact assessment procedures, audit and control reporting, documenting results, and issuing recommendations; enabling the Data Subject to exercise their rights; notifying the Competent Authority of Personal Data Breach incidents; responding to Data Subject requests and addressing complaints; monitoring and updating the records of processing activities; and handling the Controller's violations related to Personal Data and taking corrective actions. The Competent Authority shall issue rules for the appointment of the data protection officer.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["data-protection-officer", "supervision"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_33", unitLabel: "Article 33",
    title: "Records of Personal Data Processing Activities",
    text: "The Controller shall keep a record of Personal Data Processing activities during all the period Personal Data is being processed, and up to five years after the end of any Processing activity. Records shall be written, accurate, and up to date, and the Controller shall provide access to the Competent Authority upon request. The record shall include at a minimum: the Controller's name and contact details; information about the Data Protection Officer, where required in accordance with Article (32) of this Regulation; purposes of the Processing; description of Personal Data categories and Data Subjects categories; retention periods for each category where possible; categories of recipients to whom data is disclosed; description of Personal Data Transfer outside the Kingdom, including the legal basis and recipient parties; and description of the organizational, administrative, and technical security measures in place where possible. The Competent Authority shall provide templates of records.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["records-of-processing", "retention", "cross-border-transfer"],
    dependencies: [{ toUnitKey: "PDPL_IR_ART_32", relation: "CROSS_REFERENCES", origin: "EXPLICIT_REFERENCE" }],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_34", unitLabel: "Article 34",
    title: "National Register of Controllers",
    text: "The Competent Authority shall issue the rules for registration in the National Register of Controllers, provided that the rules include the Controllers that are required to register.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["supervision", "records-of-processing"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_35", unitLabel: "Article 35",
    title: "Accreditation bodies",
    text: "The Competent Authority shall issue the regulatory rules for licensing entities that issue accreditation certificates for Controllers and Processors in accordance with paragraph (2) of Article (33) of the Law. The Competent Authority shall also coordinate with the Digital Government Authority regarding licensing for entities providing services on behalf of government entities.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_36", unitLabel: "Article 36",
    title: "Auditing and Controlling",
    text: "The purpose of auditing and controlling is to ensure that the entity is properly protecting Personal Data through audits and checks of Personal Data processing activities and related controls and procedures, and identification of compliance gaps with the Law and its Regulations. When carrying out audits or controls, the following shall be respected: providing services with independence according to applicable professional standards; and developing the necessary administrative and organizational procedures and controls to ensure the accuracy and integrity of issued output. The Competent Authority shall issue the rules for licensing entities that undertake auditing or checking of Personal Data Processing activities in accordance with paragraph (3) of Article (33) of the Law, and coordinate with the Digital Government Authority regarding licensing for entities providing services on behalf of government entities.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["supervision", "enforcement"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_37", unitLabel: "Article 37",
    title: "Submitting and processing complaints",
    text: "A Data Subject may submit a complaint to the Competent Authority within a period not exceeding (90) days from the date the incident occurred or when the Data Subject became aware of it; the Competent Authority shall decide on admissibility after that period where there are reasonable causes that prevented timely submission. The Competent Authority shall receive complaints through the means it adopts, according to procedures that ensure celerity and quality, and keep a record of complaints in a dedicated register. The complaint shall include: place and time of the violation; name, identification, address, and telephone number of the complainant; information about the complained entity; a clear and specific description of the violation with evidence; and any other requirements specified by the Competent Authority. The Competent Authority shall examine and study complaints, may communicate with the complainant for relevant documents, take the necessary measures, and inform the complainant of the outcome.",
    unitType: "ARTICLE", legalWeight: "BINDING",
    topicTags: ["complaints", "enforcement"], dependencies: [],
  },
  {
    sourceKey: SK, unitKey: "PDPL_IR_ART_38", unitLabel: "Article 38",
    title: "Publication and Enforcement",
    text: "This Regulation shall be published in the official gazette and on the official website of the Competent Authority and shall come into force from the date of the Law's enforcement.",
    unitType: "ARTICLE", legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope", "enforcement"], dependencies: [],
  },
];

export const PDPL_IR_DRAFT: IngestionDocumentDraftInput = {
  sourceKey: SK,
  name: "Implementing Regulation of the Personal Data Protection Law",
  language: "en",
  jurisdiction: "Saudi Arabia",
  publisher: "Saudi Data & AI Authority (SDAIA)",
  version: "SDAIA Implementing Regulation of the PDPL (M/19, amended by M/148)",
  fileHash: PDPL_IR_FILE_HASH,
  profile: {
    sourceType: "REGULATION",
    structureType: "ARTICLE_BASED",
    defaultUnitType: "ARTICLE",
    hasChapters: false,
    hasDefinitions: true,
    hasExamples: false,
    dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
    citationStyle: "ARTICLE_AND_TITLE",
    governingTextNote:
      "SDAIA English publication; the Arabic version is the governing text. Implements the PDPL (sourceKey sa-pdpl-full). References to 'the Law' are kept in article text, not persisted as edges. Text pending human verification.",
    profileNotes:
      "All 38 articles. Art 28 (advertising/awareness consent) and Art 29 (direct marketing) are the key claim-review anchors; Art 4/11/12 (notice & consent), 20 (disclosure), 24 (breach), 26/27 (health/credit).",
  },
  units,
};
