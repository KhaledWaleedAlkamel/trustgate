// SDAIA Generative AI Guidelines (for Public) ingestion fixture.
//
// Provenance: source_documents/external/ksa/genai-guidelines/GenerativeAIPublicEN.pdf
// (Saudi Data & AI Authority, "Generative Artificial Intelligence Guidelines for
// Public", Doc SDAIA-P115E, Version 1, May 2025). SHA-256 below.
//
// GUIDELINES, not binding law: the principles and risk mitigations are
// INTERPRETIVE guidance (the engine already handles mixed legal weights — a
// guideline ranks just below a binding article on a cosine tie). Section-based
// granularity: each Principle (4.x) and each Risk (5.x) is a citable unit, plus
// Definitions / Scope / Benefits as context. Most relevant to claim review when
// an ad/announcement is AI-generated (4.3 transparency, 5.1 deepfakes, 5.3
// hallucination, 5.6 IP).
//
// Status: DRAFT. Structure machine-checked; text is a faithful transcription
// pending human verification before approval (retrieval/citation eligibility
// only, not legal sign-off).

import type { IngestionDocumentDraftInput, SourceUnitDraftInput } from "../contract";
import { GENAI_AR } from "./genaiGuidelines.ar";

export const GENAI_FILE_HASH = "c4a2451c19eb3e782d23922fd4c5a1c7e8bcb92e95c37c9509ba6bfa57739fb9";

const SK = "sa-genai-guidelines";

const units: SourceUnitDraftInput[] = [
  {
    sourceKey: SK,
    unitKey: "GENAI_DEFINITIONS",
    unitLabel: "Section 1",
    title: "Definitions",
    text: "Generative Artificial Intelligence (GenAI): a machine learning model that can create new examples similar to the training dataset; a sub-part of artificial intelligence that creates new content (text, images, sounds, icons, videos, etc.) by interpreting commands given by users, and can perform tasks requiring human cognitive abilities including responding to and formulating verbal or written commands, learning, and problem-solving. Users: any natural or legal person that consumes or makes use of the goods or services produced by GenAI systems, including companies, NGOs and individuals. Developers: any natural or legal person that develops GenAI systems, including AI developers, data scientists, and researchers.",
    unitType: "DEFINITIONS",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["definitions", "generative-ai"],
    isGlobalContext: true,
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_SCOPE",
    unitLabel: "Section 2",
    title: "Scope of this Document",
    text: "This document serves as guidance for the public, including developers and users of GenAI in the Kingdom of Saudi Arabia. It comprehensively addresses the responsible and effective development and use of GenAI in KSA and applies to all stakeholders designing, developing, deploying, implementing, using, or being affected by GenAI systems within KSA. SDAIA has formulated this document as a guideline to foster trust and understanding of GenAI systems and to help avoid negative outcomes.",
    unitType: "SECTION",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["scope", "generative-ai"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_BENEFITS",
    unitLabel: "Section 3",
    title: "Benefits of Generative AI",
    text: "GenAI is expected to transform various sectors within KSA: (3.1) Increased Efficiency and Productivity — automating routine tasks such as generating summaries, transcribing text, or generating images and videos; (3.2) Improved Communication and Collaboration — content creation, digital avatars, and virtual collaboration environments; (3.3) Informed Decision-Making — analysing and summarising multiformat data and simulating scenarios to support data-driven decisions in areas such as crisis management, healthcare, and education; (3.4) Enhanced Accessibility and Inclusion — producing materials adapted for individuals with special needs and content aligned with local dialects; (3.5) Elevated Public Service Quality — customising and expanding public service delivery across healthcare, education, social welfare, and legal assistance.",
    unitType: "COMBINED_UNIT",
    legalWeight: "CONTEXT_ONLY",
    topicTags: ["generative-ai"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_FAIRNESS",
    unitLabel: "Principle 4.1",
    title: "Fairness",
    text: "Requires stakeholders to take necessary actions to eliminate bias, discrimination, or stigmatization of individuals, communities, or groups in the design, data, development, deployment, and use of GenAI systems. Given that GenAI tools can generate content that may be discriminatory or lack representativeness, GenAI systems should be trained on data cleansed from bias and representative of affected minority groups. Developers and users should: carefully test GenAI models to ensure no bias is embedded in the codes or algorithms; gain a thorough understanding of the data used to train the tool, including its origin, contents, and how it was selected and prepared; and enhance knowledge on bias, diversity, inclusion, anti-racism, values, and ethics to better recognise biased or discriminatory content.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-fairness-bias", "ai-ethics"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_RELIABILITY",
    unitLabel: "Principle 4.2",
    title: "Reliability & Safety",
    text: "Ensures that GenAI systems adhere to set specifications and behave as designers intend. Reliability is a measure of consistency; safety is a measure of how the AI system does not pose a risk of harm or danger to society and individuals. A reliable and safe system should have built-in mechanisms to prevent harm. Developers and users should: design systems that can withstand uncertainty, instability, and volatility; establish standards and protocols for assessing reliability and securing the safety of the system's algorithm and data output; put predefined triggers/alerts in place based on system risks so the system triggers human oversight, assigned to the appropriate stakeholder; identify AI-generated content so users are alert to potential reliability issues and can check it against other sources; encourage users to complement AI-generated content with reputable sources; comprehend the quality and origins of the training data; and scrutinise content for factual accuracy and contextual relevance to prevent the dissemination of erroneous information.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-reliability-safety"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_TRANSPARENCY",
    unitLabel: "Principle 4.3",
    title: "Transparency & Explainability",
    text: "Builds and maintains the public's trust in GenAI systems. Systems must be built to be clearly explainable and have features that track how automated decisions are made so lessons can be learned if those decisions prove less than optimal. Transparency is important when building trust in human-AI interactions, and notification of AI-generated content eliminates ambiguity, helping users differentiate between automated and human responses. Developers and users should: clearly communicate when GenAI is used in interactions with the public; notify users when messages or content have been generated by AI; offer alternative, non-automated communication channels for users who prefer human interactions; and employ tools such as watermarks to assist others in identifying content generated by AI.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-transparency", "content-watermarking", "ai-accountability"],
    dependencies: [
      { toUnitKey: "GENAI_RISK_DEEPFAKES", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_ACCOUNTABILITY",
    unitLabel: "Principle 4.4",
    title: "Accountability & Responsibility",
    text: "Holds designers, vendors, procurers, developers, owners, and assessors of GenAI systems ethically responsible and liable for decisions or actions that may negatively affect individuals and/or communities. The adoption of GenAI systems may entail legal and ethical implications, including the risk of infringing intellectual property rights, concerns about data privacy, and the potential for human rights violations. Developers and users should: ensure data is properly acquired, classified, processed, and accessible to ease human intervention and control; ensure data quality checks and validate data integrity; build and validate models responsibly; adhere to relevant legislation such as the Personal Data Protection Law and Intellectual Property Laws to ensure compliance and protect user rights; and consult legal professionals to assess and mitigate risks associated with deploying GenAI systems.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-accountability", "intellectual-property"],
    dependencies: [{ toUnitKey: "GENAI_RISK_IP", relation: "RELATED_TO", origin: "SEMANTIC" }],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_PRIVACY",
    unitLabel: "Principle 4.5",
    title: "Privacy & Security",
    text: "Requires all GenAI systems to be built and operated in ways that protect the privacy of the data they collect. GenAI systems should employ best-practice data security measures developed by the national authorities to prevent data breaches that could lead to reputational, psychological, financial, professional, or other harm. Developers and users should: ensure adequate privacy and security measures when using classified data to train GenAI modules; implement rigorous data protection measures and consider the principles outlined in the Personal Data Protection Law; assess the risks resulting from use of the GenAI tool according to the AI ethics principles (little or no risk, limited risk, high risk, unacceptable risk); implement privacy and security by design, protecting the architectural dimensions of the AI model from malicious attacks and from unauthorized modification or damage; and continuously revisit the privacy impact assessment and risk management assessment so societal and ethical considerations are regularly evaluated.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["generative-ai", "security-safeguards", "privacy-policy", "impact-assessment"],
    dependencies: [
      { toUnitKey: "GENAI_RISK_DATA_BREACH", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_HUMANITY",
    unitLabel: "Principle 4.6",
    title: "Humanity",
    text: "AI systems should be built using an ethical methodology that is just and ethically permissible, based on intrinsic and fundamental human rights and cultural values, to generate a beneficial impact on individual stakeholders and communities in both the long and short term. Predictive models should not be designed to deceive, manipulate, or condition behavior that is not meant to empower, aid, or augment human skills, but should adopt a more human-centric design approach that allows for human choice and determination.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-ethics"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_PRIN_SOCIAL_ENV",
    unitLabel: "Principle 4.7",
    title: "Social & Environmental Benefits",
    text: "This principle embraces the beneficial and positive impact of social and environmental priorities that should benefit individuals and the wider community, focusing on sustainable goals and objectives. GenAI systems should neither cause nor accelerate harm or otherwise adversely affect human beings, but rather contribute to empowering and complementing social and environmental progress while addressing associated social and environmental ills. This entails the protection of social good as well as environmental sustainability.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-ethics"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_DEEPFAKES",
    unitLabel: "Risk 5.1",
    title: "Deepfakes and Misrepresentation",
    text: "GenAI's ability to create realistic text, images, and audio can be used for harmful purposes like scams, financial fraud, blackmail, and sophisticated identity theft. Individuals can exploit data from social media and other platforms to create fake digital representations (deepfakes), and distinguishing between real and fake content is becoming more challenging. Mitigation measures: Watermark Implementation — all GenAI services should include identifiable watermarks to help detect and flag deepfakes and AI-synthesized content without affecting legitimate use; 'Know Your Customer' (KYC) protocols for cloud/GPU/TPU providers, requiring proof-of-identity to access powerful tools; Output Verification — services should analyse generated content for inappropriate content (hate-speech, money-transfer requests) and the use of public figures' faces and voice samples; and Enhanced Digital Literacy and Online Safety — training and awareness on the risks of deepfakes, limiting personal information exposure online, and authenticating information requests through trusted channels.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["deepfakes", "content-watermarking", "ai-misinformation"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_SAFETY",
    unitLabel: "Risk 5.2",
    title: "Safety Threats",
    text: "While GenAI is a great tool to access information on a broad range of topics, when manipulated with malicious intent it can compromise public safety and security on an unprecedented scale. Mitigation measures: Content Moderation and Filtering Systems — deploy robust systems to detect, flag, and prevent the dissemination of harmful or malicious content, verifying both the user prompt and the model's output, with regular updates; Training Dataset Filtering — minimise potentially dangerous information in training datasets; and Limiting Open Access / Open Source for scientific GenAI models that could create safety threats (e.g., protein synthesis), requiring users to verify identity and intended research use.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-reliability-safety"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_MISINFORMATION",
    unitLabel: "Risk 5.3",
    title: "Misinformation and Hallucination",
    text: "Due to the nature of GenAI text models, some information they provide might be incorrect; models can over-confidently generate 'facts' that are complete fiction (AI hallucination). Without critical review there is a risk of unintentional misinformation. Mitigation measures: Content Verification and Citation — publicly available GenAI services should estimate the accuracy of information before displaying it and cite sources; if the model cannot produce a response with a high level of accuracy and identify its sources, the output should be replaced with a pre-defined message warning users that the information may not be accurate; Content Labeling — embed watermarks in outputs based on media type; User Vigilance and Fact-checking — users should scrutinise and fact-check content against trustworthy sources and look for indications that content was AI-generated; and Raising Awareness that outputs can be inaccurate, outdated, biased, or deceptive.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-misinformation", "content-watermarking", "ai-transparency"],
    dependencies: [
      { toUnitKey: "GENAI_RISK_DEEPFAKES", relation: "RELATED_TO", origin: "SEMANTIC" },
    ],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_DATA_BREACH",
    unitLabel: "Risk 5.4",
    title: "Classified Data Breaches",
    text: "When interacting with GenAI, users might unintentionally expose sensitive information, because GenAI services may use information received through prompts as training data, which can then be exposed to third parties. This is complicated by the fact that GenAI models do not store information in traditional document form, making it harder to identify leaks or make the model 'unlearn' the information. Mitigation measures: GenAI Usage Protocols — organizations should implement policies prohibiting users from entering classified information into third-party tools, detailing acceptable content-generation practices and oversight; Employee Awareness and Training — emphasise that existing and upcoming legal requirements remain binding (data governance, cybersecurity, government data classification, personal data protection, intellectual property); and User Data Control — providers should give users the option to refuse use of their data for AI training and to remove prompt history on request in accordance with relevant laws.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["security-safeguards", "generative-ai", "disclosure"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_CERT_FRAUD",
    unitLabel: "Risk 5.5",
    title: "Certification Fraud",
    text: "Human certification processes such as exams and professional evaluations are essential benchmarks of competence and institutional credibility, but GenAI's ability to craft human-like specialized content can be misused to produce answers, essays, or detailed research, undermining educational and professional standards. Because AI-generated content is original and not directly copied, it is harder to detect with standard anti-plagiarism tools. Mitigation measures: Assessment Enhancement — review assessments for resilience against AI-aided fraud (e.g., in-person assessments, revised formats), especially for vital certifications like critical infrastructure access or medical practice licenses; Education and Training to recognise misuse and suspicious behavior; Guidelines and Policies developed with students and educators; and Query Proficiency training in crafting effective prompts.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-misinformation", "ai-ethics"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_IP",
    unitLabel: "Risk 5.6",
    title: "Intellectual Property Infringement and Protection",
    text: "The rise of GenAI has brought to the forefront the unauthorized use or replication of copyrighted material, potentially leading to legal liabilities; the risk extends to both the unauthorized use of existing copyrighted material and the creation of novel content by AI that may inadvertently infringe IP rights. Mitigation measures: IP Licensing and Due Diligence — developers should obtain licenses for any IP included in training data, preventing indiscriminate content scraping; Customers should perform due diligence to confirm whether AI models were trained with protected content before using them; and Creator Permission and Compensation — services should obtain original content IP-holder permission before generating content based on their IP and establish compensation mechanisms (e.g., contributor funds) to fairly remunerate creators whose IP is used in training sets.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["intellectual-property"],
    dependencies: [],
  },
  {
    sourceKey: SK,
    unitKey: "GENAI_RISK_VARIABILITY",
    unitLabel: "Risk 5.7",
    title: "Variability of Outputs",
    text: "GenAI services operate differently from traditional 'programmed' services where output adheres to pre-defined algorithms in 100 percent of cases; furthermore, developers may update their offerings without informing end users, so users should be very vigilant when relying on GenAI outputs. Mitigation measures: Clear Annotation for AI-Generated Code — developers using GenAI coding tools should add clear annotations in the source code indicating AI generation, promoting transparency and accountability; Regularly Verify and Validate AI-generated code and content, especially in critical applications; Stay Informed About Updates by subscribing to provider notifications; and Build Expertise in understanding GenAI to better evaluate and refine outputs.",
    unitType: "SECTION",
    legalWeight: "INTERPRETIVE",
    topicTags: ["ai-reliability-safety", "ai-transparency"],
    dependencies: [],
  },
];

export const GENAI_DRAFT: IngestionDocumentDraftInput = {
  sourceKey: SK,
  name: "Generative AI Guidelines for Public (SDAIA)",
  language: "en",
  jurisdiction: "Saudi Arabia",
  publisher: "Saudi Data & AI Authority (SDAIA)",
  version: "SDAIA-P115E, Version 1 (May 2025)",
  fileHash: GENAI_FILE_HASH,
  profile: {
    sourceType: "GUIDELINES",
    structureType: "SECTION_BASED",
    defaultUnitType: "SECTION",
    hasChapters: false,
    hasDefinitions: true,
    hasExamples: false,
    dependencyStrategy: "MANUAL_DEPENDENCY_MAP",
    citationStyle: "SECTION_AND_TITLE",
    governingTextNote:
      "SDAIA English publication; interpretive guidance (not binding law). References to 'the Personal Data Protection Law' and 'Intellectual Property Laws' are kept in text, not persisted as edges. Text pending human verification.",
    profileNotes:
      "17 section units (3 context + 7 principles 4.1–4.7 + 7 risks 5.1–5.7). Most relevant to claim review when an ad/announcement is AI-generated: Principle 4.3 (transparency / disclose AI content + watermarks), Risk 5.1 (deepfakes), Risk 5.3 (misinformation/hallucination), Risk 5.6 (IP).",
  },
  units: units.map((u) => ({ ...u, ...GENAI_AR[u.unitKey] })),
};
