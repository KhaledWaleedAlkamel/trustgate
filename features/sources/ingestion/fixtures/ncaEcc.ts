// NCA ECC-2:2024 ingestion fixture — all 28 subdomains across the 4 main domains.
//
// Provenance: source_documents/external/ksa/Essential Cybersecurity Controls ECC/
// ECC--2024-EN.pdf. Public (TLP: White). The Arabic version is the binding text.
//
// Granularity: the SUBDOMAIN is the citable unit (28 units), each carrying its
// objective + the substance of its controls. This is the meaningful atom for
// reviewing claims ("we encrypt data", "we're ECC compliant") — finer than the
// 108 individual "shall be documented" clauses, comprehensive across every area.
//
// Status: DRAFT. Structure is machine-checked; text is a faithful transcription
// pending human verification before approval. This proves the heterogeneous
// (control-hierarchy) ingestion path alongside PDPL's article structure.

import type {
  IngestionDocumentDraftInput,
  SourceUnitDraftInput,
} from "../contract";

export const NCA_ECC_FILE_HASH =
  "146505199e5374d99302fc3d7e1fdc73b6e2f3292fefd535d5dd891294a81db1";

const units: SourceUnitDraftInput[] = [
  // ── Domain 1 — Cybersecurity Governance ──────────────────────────────
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_1", unitLabel: "ECC 1-1",
    title: "Cybersecurity Strategy",
    text: "Objective: ensure the entity's action plans, objectives, and projects contribute to compliance with relevant legislative and regulatory requirements. The cybersecurity strategy shall be identified, documented, and approved by the Authorized Official; an action plan shall execute it; and it shall be reviewed at planned intervals.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-strategy", "cybersecurity-governance"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_2", unitLabel: "ECC 1-2",
    title: "Cybersecurity Management",
    text: "Objective: ensure the Authorized Official supports the implementation and management of cybersecurity programs. A cybersecurity department independent from the IT department shall be established; cybersecurity positions shall be filled by full-time qualified Saudi professionals; and a cybersecurity supervisory committee shall be established.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-governance", "cybersecurity-roles"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_3", unitLabel: "ECC 1-3",
    title: "Cybersecurity Policies and Procedures",
    text: "Objective: ensure cybersecurity requirements are documented and communicated. The cybersecurity department shall identify, document, approve, and communicate cybersecurity policies and procedures; implement them; support them with technical security standards (e.g. firewalls, databases, operating systems); and review and update them.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-governance"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_4", unitLabel: "ECC 1-4",
    title: "Cybersecurity Roles and Responsibilities",
    text: "Objective: ensure roles and responsibilities are clearly defined for all parties implementing cybersecurity controls. The Authorized Official shall identify, document, and approve the cybersecurity governance structure, roles, and responsibilities, assign the persons concerned, avoid conflicts of interest, and review them periodically.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-roles", "cybersecurity-governance"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_5", unitLabel: "ECC 1-5",
    title: "Cybersecurity Risk Management",
    text: "Objective: manage cybersecurity risks in a methodological approach to protect information and technology assets. A risk management methodology and procedures shall be defined and implemented; risk assessment shall be performed at least at the early stage of technology projects, before major changes to infrastructure, during planning to obtain third-party services, and before releasing new technology products and services.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["risk-management"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_6", unitLabel: "ECC 1-6",
    title: "Cybersecurity in Information and Technology Project Management",
    text: "Objective: ensure cybersecurity requirements are included in project management. Requirements shall cover vulnerability assessment and remediation, secure configuration and hardening before launch, secure coding standards, trusted and licensed development sources, compliance testing of software, and secure integration between applications.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["secure-development", "risk-management"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_7", unitLabel: "ECC 1-7",
    title: "Compliance with Cybersecurity Standards, Laws and Regulations",
    text: "Objective: ensure the entity's cybersecurity program complies with relevant legislative and regulatory requirements. Where there are nationally approved international agreements or commitments including cybersecurity requirements, the entity shall identify and comply with them.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-compliance"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_8", unitLabel: "ECC 1-8",
    title: "Periodical Cybersecurity Review and Audit",
    text: "Objective: ensure cybersecurity controls are implemented and applicable. The cybersecurity department shall periodically review control implementation; implementation shall be independently audited by parties other than the cybersecurity department (per GAAS, avoiding conflict of interest); and results shall be documented and presented to the supervisory committee and the Authorized Official.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cybersecurity-compliance", "supervision"],
    dependencies: [{ toUnitKey: "NCA_ECC_1_7", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_9", unitLabel: "ECC 1-9",
    title: "Cybersecurity in Human Resources",
    text: "Objective: manage personnel cybersecurity risks prior to, during, and upon end of employment. Requirements shall include non-disclosure and cybersecurity clauses in employment contracts, screening/vetting for critical and privileged positions, cybersecurity awareness during onboarding and employment, and immediate revocation of powers upon termination.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["human-resources-security"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_1_10", unitLabel: "ECC 1-10",
    title: "Cybersecurity Awareness and Training Program",
    text: "Objective: ensure personnel have the required security awareness and skills. A cybersecurity awareness program delivered through multiple channels shall be developed and implemented, covering secure handling of email (especially phishing), mobile devices and storage media, secure internet browsing, and secure use of social media; specialized training shall be provided to cybersecurity, development, and executive personnel.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["awareness-training"], dependencies: [],
  },

  // ── Domain 2 — Cybersecurity Defense ─────────────────────────────────
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_1", unitLabel: "ECC 2-1",
    title: "Asset Management",
    text: "Objective: ensure the entity has an accurate, updated inventory of all information and technology assets. Cybersecurity requirements for managing assets shall be defined and implemented; an acceptable-use policy shall be approved and communicated; and assets shall be classified, labeled, and handled per relevant legislative and regulatory requirements.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["asset-management"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_2", unitLabel: "ECC 2-2",
    title: "Identity and Access Management",
    text: "Objective: protect logical access to information and technology assets, prevent unauthorized access, and restrict access to what is necessary. Requirements shall include multi-factor authentication, user authorization based on Need-to-Know, Need-to-Use, Least Privilege, and Segregation of Duties principles, privileged access management, and periodic review of identities and access rights.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["access-management"],
    dependencies: [{ toUnitKey: "NCA_ECC_2_7", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_3", unitLabel: "ECC 2-3",
    title: "Information System and Processing Facilities Protection",
    text: "Objective: protect information systems, processing facilities, and workstations against cyber risks. Requirements shall include protection from viruses and malware using advanced technologies, strict restriction on external storage media, patch management for systems and applications, and centralized clock synchronization with a trusted source (e.g. SASO).",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["systems-protection"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_4", unitLabel: "ECC 2-4",
    title: "Email Protection",
    text: "Objective: protect the entity's email service against cyber risks. Requirements shall include analyzing and filtering email (especially phishing and spam) with advanced techniques, multi-factor authentication for remote and webmail access, email archiving and backup, protection against Advanced Persistent Threats (APT), and validation of email domains using SPF, DKIM, and DMARC.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["email-security"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_5", unitLabel: "ECC 2-5",
    title: "Networks Security Management",
    text: "Objective: protect the entity's networks against cyber risks. Requirements shall include logical/physical network segmentation and isolation using firewalls and defense-in-depth, isolation of production from test/development networks, secure browsing and internet connectivity, wireless network security, Intrusion Prevention Systems (IPS), DNS security, and protection against Distributed Denial of Service (DDoS) attacks.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["network-security"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_6", unitLabel: "ECC 2-6",
    title: "Mobile Devices Security",
    text: "Objective: protect mobile devices (laptops, smartphones, tablets) and personnel BYOD, and securely handle the entity's sensitive information on them. Requirements shall include separation and encryption of entity data on mobile devices and BYOD, controlled and restricted use, secure deletion of data on device loss or end of employment, and security awareness for users.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["mobile-security", "encryption"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_7", unitLabel: "ECC 2-7",
    title: "Data and Information Protection",
    text: "Objective: ensure the confidentiality, integrity, accuracy, and availability of the entity's data and information, per relevant legislative and regulatory requirements. Cybersecurity requirements for protecting and handling data shall be defined and implemented based on the data's classification level, and reviewed periodically.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["security-safeguards", "data-accuracy"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_8", unitLabel: "ECC 2-8",
    title: "Cryptography",
    text: "Objective: ensure proper and efficient use of cryptography to protect electronic information assets. Requirements shall meet at least the National Cryptographic Standards published by the NCA, with approved cryptographic systems, secure management of cryptographic keys throughout their lifecycle, and encryption of data in-transit and at-rest according to its classification.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cryptography", "encryption"],
    dependencies: [{ toUnitKey: "NCA_ECC_2_7", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_9", unitLabel: "ECC 2-9",
    title: "Backup and Recovery Management",
    text: "Objective: protect the entity's data, information, and technical configurations against cyber risks. Requirements shall include backup scope covering critical technology and information assets, the ability to quickly recover data and systems after cybersecurity incidents, and periodic testing of backup recovery effectiveness.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["backup-recovery"],
    dependencies: [{ toUnitKey: "NCA_ECC_3_1", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_10", unitLabel: "ECC 2-10",
    title: "Vulnerabilities Management",
    text: "Objective: ensure timely detection and effective remediation of technical vulnerabilities to minimize the probability of exploitation. Requirements shall include periodic vulnerability assessment and detection, classification of vulnerabilities by severity, remediation based on classification and risk, patch management verified in a non-production environment before applying, and subscription to trusted sources for new vulnerabilities.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["vulnerability-management"],
    dependencies: [{ toUnitKey: "NCA_ECC_2_11", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_11", unitLabel: "ECC 2-11",
    title: "Penetration Testing",
    text: "Objective: assess and test the efficiency of the entity's cybersecurity defenses through simulation of actual cyber-attacks to discover unknown weaknesses. The scope of penetration testing shall include all externally provided services via the Internet and their components, including infrastructure, websites, web applications, smartphone and tablet applications, email, and remote access, and shall be conducted periodically.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["penetration-testing"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_12", unitLabel: "ECC 2-12",
    title: "Cybersecurity Event Logs and Monitoring Management",
    text: "Objective: ensure timely collection, analysis, and monitoring of cybersecurity event logs for proactive detection and management of cyber-attacks. Requirements shall include activating event logs for critical assets, privileged accounts, and remote access; identifying SIEM techniques; continuous monitoring of event logs; and a log retention period of at least 12 months.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["event-logging", "monitoring"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_13", unitLabel: "ECC 2-13",
    title: "Cybersecurity Incident and Threat Management",
    text: "Objective: ensure timely identification, detection, and effective management of cybersecurity incidents and proactive response to threats. Requirements shall include incident response plans and escalation procedures, incident classification, reporting cybersecurity incidents to the NCA, sharing incident notifications and threat intelligence with the NCA, and collecting and handling threat intelligence feeds.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["incident-management"],
    dependencies: [{ toUnitKey: "NCA_ECC_2_12", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_14", unitLabel: "ECC 2-14",
    title: "Physical Security",
    text: "Objective: protect information and technology assets against unauthorized physical access, loss, theft, and damage. Requirements shall include authorized access to critical areas (data centers, disaster recovery centers, network rooms), access and monitoring logs (CCTV) and protection of those logs, and secure destruction and re-use of physical assets holding classified information.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["physical-security"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_2_15", unitLabel: "ECC 2-15",
    title: "Web Application Security",
    text: "Objective: protect the entity's external web applications against cyber risks. Requirements shall include use of a web application firewall, adoption of the multi-tier architecture principle, use of secure protocols (e.g. HTTPS), a clear secure-usage policy for users, and user authentication with factors defined per impact assessment of authentication failure.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["web-application-security"], dependencies: [],
  },

  // ── Domain 3 — Cybersecurity Resilience ──────────────────────────────
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_3_1", unitLabel: "ECC 3-1",
    title: "Cybersecurity Resilience Aspects of Business Continuity Management (BCM)",
    text: "Objective: ensure the inclusion of cybersecurity resilience requirements in business continuity management and minimize the impact of disruptions to the entity's critical e-services and information processing facilities caused by cyber risks. Requirements shall include ensuring the continuity of cybersecurity systems and procedures, developing response plans for cybersecurity incidents that may affect business continuity, and developing disaster recovery plans.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["business-continuity", "backup-recovery"], dependencies: [],
  },

  // ── Domain 4 — Third-Party and Cloud Computing Cybersecurity ─────────
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_4_1", unitLabel: "ECC 4-1",
    title: "Third-Party Cybersecurity",
    text: "Objective: protect the entity's assets against third-party cybersecurity risks (IT outsourcing, cybersecurity outsourcing, and managed services). Contracts and agreements (e.g. SLAs) shall include non-disclosure clauses and secure removal of the entity's data upon end of service, communication procedures in case of a cybersecurity incident, and obligating the third party to apply the entity's cybersecurity requirements. A risk assessment shall be conducted before signing; managed-service centers using remote access shall be fully located in the Kingdom of Saudi Arabia.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["third-party-cybersecurity"], dependencies: [],
  },
  {
    sourceKey: "sa-nca-ecc-full", unitKey: "NCA_ECC_4_2", unitLabel: "ECC 4-2",
    title: "Cloud Computing and Hosting Cybersecurity",
    text: "Objective: ensure proper remediation of cyber risks and protection of the entity's information and technology assets hosted, processed, or managed by third parties on cloud computing services. In addition to the applicable controls in Main Domains 1, 2, and 3 and Subdomain 4-1, requirements shall include protection of the entity's data by cloud and hosting service providers according to its classification level and its return in a usable format upon service completion, and separation of the entity's environment (especially virtual servers) from the environments of other tenants.",
    unitType: "CONTROL", legalWeight: "BINDING",
    topicTags: ["cloud-security", "third-party-cybersecurity"],
    dependencies: [{ toUnitKey: "NCA_ECC_4_1", relation: "DEPENDS_ON", origin: "EXPLICIT_REFERENCE" }],
  },
];

export const NCA_ECC_DRAFT: IngestionDocumentDraftInput = {
  sourceKey: "sa-nca-ecc-full",
  name: "Essential Cybersecurity Controls (ECC-2:2024)",
  language: "en",
  jurisdiction: "Saudi Arabia",
  publisher: "National Cybersecurity Authority (NCA)",
  version: "ECC-2:2024",
  fileHash: NCA_ECC_FILE_HASH,
  profile: {
    sourceType: "STANDARD",
    structureType: "MIXED",
    defaultUnitType: "CONTROL",
    hasChapters: true,
    hasDefinitions: true,
    hasExamples: false,
    dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
    citationStyle: "CUSTOM",
    governingTextNote:
      "English version transcribed for retrieval; the Arabic version is the binding text. Subdomain-level units; text pending human verification.",
    profileNotes:
      "ECC-2:2024 — 4 domains, 28 subdomains, 108 main controls. Ingested at subdomain granularity (28 units). Public, TLP: White.",
  },
  units,
};
