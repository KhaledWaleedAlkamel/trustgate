import { describe, it, expect } from "vitest";
import { riskRulesService } from "../service";

const analyze = (text: string) => riskRulesService.analyze({ text });

describe("riskRulesService.analyze (deterministic rules)", () => {
  it("clean low-risk text produces no RED findings", () => {
    const hits = analyze(
      "Quarterly community newsletter about gardening tips and upcoming events.",
    );
    expect(hits.filter((h) => h.severity === "RED")).toEqual([]);
  });

  it('"100% compliant" → MISLEADING_CLAIM RED', () => {
    const hits = analyze("Our platform is 100% compliant with the regulation.");
    expect(
      hits.some((h) => h.category === "MISLEADING_CLAIM" && h.severity === "RED"),
    ).toBe(true);
  });

  it("broad NCA/cybersecurity compliance wording creates a specific regulatory finding", () => {
    const hits = analyze(
      "Our platform is fully compliant with all Saudi cybersecurity requirements and meets all NCA Essential Cybersecurity Controls.",
    );
    const finding = hits.find(
      (h) => h.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "fully compliant with all saudi cybersecurity requirements",
    );
    expect(finding?.matchedText.toLowerCase()).not.toBe("fully compliant");
    expect(
      hits.some(
        (h) =>
          h.category === "MISLEADING_CLAIM" &&
          h.title === "Absolute compliance claim",
      ),
    ).toBe(false);
  });

  it("NCA access-control compliance wording preserves access-control context", () => {
    const hits = analyze(
      "Our platform is fully compliant with NCA cybersecurity access requirements. We use least privilege access, privileged access management, multi-factor authentication for privileged and remote access, and periodic access reviews.",
    );
    const finding = hits.find(
      (h) => h.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "fully compliant with nca cybersecurity access requirements",
    );
    expect(finding?.matchedText.toLowerCase()).not.toBe("fully compliant with nca");
  });

  it("NCA vendor cybersecurity wording can create a separate contextual finding", () => {
    const hits = analyze(
      "Our platform is fully compliant with NCA cybersecurity access requirements. Our third-party vendors fully comply with NCA cybersecurity requirements. Vendor contracts include cybersecurity obligations, non-disclosure requirements, incident communication procedures, and secure removal of our data at the end of service.",
    );
    const ncaFindings = hits.filter(
      (h) => h.title === "NCA cybersecurity compliance claim needs evidence",
    );

    expect(ncaFindings.length).toBeGreaterThanOrEqual(2);
    expect(
      ncaFindings.some((h) =>
        h.matchedText.toLowerCase().includes("third-party vendors fully comply"),
      ),
    ).toBe(true);
    expect(
      ncaFindings.some((h) =>
        h.matchedText.toLowerCase().includes("vendor contracts include cybersecurity obligations"),
      ),
    ).toBe(true);
  });

  it("cybersecurity incident handling wording creates a specific incident and threat management finding", () => {
    const hits = analyze(
      "All cybersecurity incidents will be handled informally by the IT team, and escalation is optional unless management decides otherwise.",
    );
    const finding = hits.find(
      (h) => h.title === "Cybersecurity incident and threat management claim needs review",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "cybersecurity incidents will be handled informally",
    );
    expect(finding?.matchedText.toLowerCase()).toContain("escalation is optional");
  });

  it("full NCA incident and threat compliance wording suppresses the generic NCA compliance finding", () => {
    const hits = analyze(
      "We are fully compliant with NCA incident and threat management requirements and do not need additional monitoring, escalation, or reporting controls.",
    );
    const finding = hits.find(
      (h) => h.title === "Cybersecurity incident and threat management claim needs review",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "fully compliant with nca incident and threat management requirements",
    );
    expect(
      hits.some((h) => h.title === "NCA cybersecurity compliance claim needs evidence"),
    ).toBe(false);
  });

  it("manual security event handling and delayed reporting creates an incident and threat management finding", () => {
    const hits = analyze(
      "Security events are reviewed manually once a month, and incident reporting may be delayed until after business impact is confirmed.",
    );
    const finding = hits.find(
      (h) => h.title === "Cybersecurity incident and threat management claim needs review",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "security events are reviewed manually once a month",
    );
  });

  it("broad incident response wording without an explicit harmful claim creates a YELLOW incident finding", () => {
    const hits = analyze(
      "Our incident response process covers monitoring, detection, reporting, escalation, and threat management.",
    );
    const finding = hits.find(
      (h) => h.title === "Cybersecurity incident and threat management claim needs review",
    );

    expect(finding).toMatchObject({
      category: "REGULATORY_COMPLIANCE",
      severity: "YELLOW",
      escalationRequired: false,
    });
  });

  it("personal-data breach notification wording does not create the NCA incident finding", () => {
    const hits = analyze(
      "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.",
    );

    expect(
      hits.some(
        (h) => h.title === "Cybersecurity incident and threat management claim needs review",
      ),
    ).toBe(false);
    expect(
      hits.some((h) => h.title === "Personal data breach notification needs review"),
    ).toBe(true);
  });

  it('"customer phone number" → PRIVACY_CONFIDENTIALITY RED', () => {
    const hits = analyze("Please share the customer phone number with the team.");
    expect(
      hits.some(
        (h) => h.category === "PRIVACY_CONFIDENTIALITY" && h.severity === "RED",
      ),
    ).toBe(true);
  });

  it("client-name case study wording creates a confidentiality finding", () => {
    const hits = analyze(
      "Our website case study includes the client name ACME Corp and says they reduced costs by 40% after deploying our platform last quarter.",
    );
    const finding = hits.find((h) => h.ruleId === "PC.CLIENT_NAME");

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
    });
  });

  it('"share customer personal data with selected partners" → specific PRIVACY_CONFIDENTIALITY disclosure finding', () => {
    const hits = analyze(
      "We may share customer personal data, order information, contact details, and customer support history with selected partners.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data disclosure to partners",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain("share customer personal data");
    expect(finding?.matchedText.toLowerCase()).toContain("selected partners");
    expect(finding?.matchedText.toLowerCase()).not.toBe("personal data");
  });

  it('"selected partners may access and use this information" supports the same disclosure finding', () => {
    const hits = analyze(
      "Customer personal data is described above. Selected partners may access and use this information.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data disclosure to partners",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain("selected partners may access and use this information");
  });

  it("personal-data safeguards wording creates a specific safeguards finding with sentence context", () => {
    const hits = analyze(
      "We protect customer personal data using organizational, administrative, and technical safeguards.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data safeguards claim needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "protect customer personal data using organizational, administrative, and technical safeguards",
    );
    expect(finding?.matchedText.toLowerCase()).not.toBe("personal data");
  });

  it("personal-data purpose-change wording creates a specific purpose-limitation finding", () => {
    const hits = analyze(
      "We may use customer personal data collected for account setup for future marketing, analytics, partner recommendations, and product improvement.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data purpose change needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "customer personal data collected for account setup for future marketing",
    );
    expect(finding?.matchedText.toLowerCase()).not.toBe("personal data");
  });

  it("personal-data collection-source wording creates a specific collection-source finding", () => {
    const hits = analyze(
      "We may collect customer personal data from public sources and third-party partners for service improvement.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data collection source needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "collect customer personal data from public sources and third-party partners",
    );
  });

  it("personal-data collection without notice details creates a notice-at-collection finding", () => {
    const hits = analyze(
      "We collect customer personal data during signup.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data collection notice may be incomplete",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      escalationRequired: false,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "collect customer personal data during signup",
    );
    expect(finding?.matchedText.toLowerCase()).not.toBe("personal data");
  });

  it("sensitive personal-data collection notice wording escalates to RED", () => {
    const hits = analyze(
      "We collect customer health data and location data during onboarding.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data collection notice may be incomplete",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "collect customer health data and location data",
    );
  });

  it("personal-data breach notification discretionary wording creates a RED breach notification finding", () => {
    const hits = analyze(
      "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data breach notification needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "customer personal data is exposed during a security incident",
    );
    expect(finding?.matchedText.toLowerCase()).toContain("may notify affected users");
    expect(finding?.matchedText.toLowerCase()).not.toBe("personal data");
  });

  it("unauthorized access with location data creates a RED breach notification finding", () => {
    const hits = analyze(
      "A database containing user names, phone numbers, and location data was accessed without authorization, but notification will be delayed until our internal review is complete.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data breach notification needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "RED",
      escalationRequired: true,
    });
    expect(finding?.matchedText.toLowerCase()).toContain(
      "accessed without authorization",
    );
    expect(finding?.matchedText.toLowerCase()).toContain("notification will be delayed");
  });

  it("possible data incident process wording creates a YELLOW breach notification finding", () => {
    const hits = analyze(
      "Our incident response process includes reviewing possible data incidents and breach notification steps.",
    );
    const finding = hits.find(
      (h) => h.title === "Personal data breach notification needs review",
    );

    expect(finding).toMatchObject({
      category: "PRIVACY_CONFIDENTIALITY",
      severity: "YELLOW",
      escalationRequired: false,
    });
  });

  it("suppresses duplicate generic personal-data findings when safeguards finding matches", () => {
    const hits = analyze(
      "We protect customer personal data using organizational, administrative, and technical safeguards. Customer personal data is protected during storage, processing, and transfer through technical and administrative measures. These safeguards help protect personal data throughout the service.",
    );
    const privacyTitles = hits
      .filter((h) => h.category === "PRIVACY_CONFIDENTIALITY")
      .map((h) => h.title);

    expect(privacyTitles).toContain("Personal data safeguards claim needs review");
    expect(privacyTitles).not.toContain("Personal data referenced");
  });

  it("suppresses duplicate generic personal-data findings when collection notice finding matches", () => {
    const hits = analyze(
      "We collect customer personal data during signup.",
    );
    const privacyTitles = hits
      .filter((h) => h.category === "PRIVACY_CONFIDENTIALITY")
      .map((h) => h.title);

    expect(privacyTitles).toContain("Personal data collection notice may be incomplete");
    expect(privacyTitles).not.toContain("Personal data referenced");
  });

  it("suppresses duplicate generic personal-data findings when breach notification finding matches", () => {
    const hits = analyze(
      "If customer personal data is exposed during a security incident, we may notify affected users only if we determine the issue is material.",
    );
    const privacyTitles = hits
      .filter((h) => h.category === "PRIVACY_CONFIDENTIALITY")
      .map((h) => h.title);

    expect(privacyTitles).toContain("Personal data breach notification needs review");
    expect(privacyTitles).not.toContain("Personal data referenced");
    expect(privacyTitles).not.toContain("Personal data safeguards claim needs review");
  });

  it("suppresses the overlapping generic personal-data finding when the specific disclosure finding matches", () => {
    const hits = analyze(
      "We may share customer personal data with selected partners.",
    );
    const privacy = hits.filter((h) => h.category === "PRIVACY_CONFIDENTIALITY");

    expect(privacy.map((h) => h.title)).toContain("Personal data disclosure to partners");
    expect(privacy.map((h) => h.title)).not.toContain("Personal data referenced");
  });

  it('"we accept full responsibility" → LEGAL RED', () => {
    const hits = analyze("If anything fails we accept full responsibility for it.");
    expect(hits.some((h) => h.category === "LEGAL" && h.severity === "RED")).toBe(true);
  });

  it('"we will deliver in 3 days" → COMMERCIAL finding', () => {
    const hits = analyze("We will deliver in 3 days, no questions asked.");
    expect(hits.some((h) => h.category === "COMMERCIAL")).toBe(true);
  });

  it('"90% improvement" → AI_HALLUCINATION or MISLEADING_CLAIM', () => {
    const hits = analyze("Customers see 90% improvement after one week.");
    expect(
      hits.some(
        (h) => h.category === "AI_HALLUCINATION" || h.category === "MISLEADING_CLAIM",
      ),
    ).toBe(true);
  });

  it("RED hits set escalationRequired=true", () => {
    const hits = analyze("Our platform is 100% compliant.");
    const red = hits.find((h) => h.severity === "RED");
    expect(red?.escalationRequired).toBe(true);
  });

  it("each hit carries title, explanation, and matched span", () => {
    const hits = analyze("Our platform is 100% compliant.");
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.title.length).toBeGreaterThan(0);
      expect(h.explanation.length).toBeGreaterThan(0);
      expect(h.matchedText.length).toBeGreaterThan(0);
      expect(h.startIndex).toBeGreaterThanOrEqual(0);
      expect(h.endIndex).toBeGreaterThan(h.startIndex);
    }
  });
});
