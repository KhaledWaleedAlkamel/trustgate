// PDPL Article 10 deterministic metadata v1.

import { describe, it, expect } from "vitest";
import {
  extractPdplArticle10PurposeChangeMetadata,
  parseFindingMetadata,
  PDPL_ARTICLE_10_PROFILE,
  PDPL_ARTICLE_10_RULE_ID,
  TAG_LABELS,
} from "../metadata";

describe("extractPdplArticle10PurposeChangeMetadata", () => {
  it("returns null for any rule other than the purpose-change rule", () => {
    expect(
      extractPdplArticle10PurposeChangeMetadata(
        "PC.PARTNER_DATA_DISCLOSURE",
        "We may share personal data with partners.",
      ),
    ).toBeNull();
  });

  it("returns null for empty matched text", () => {
    expect(
      extractPdplArticle10PurposeChangeMetadata(PDPL_ARTICLE_10_RULE_ID, ""),
    ).toBeNull();
  });

  it("produces the PDPL Article 10 profile and a fully-typed tag map for the canonical example", () => {
    const meta = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "customer personal data collected for account setup for future marketing, analytics, partner recommendations, and product improvement",
    );
    expect(meta).not.toBeNull();
    expect(meta!.profile).toBe(PDPL_ARTICLE_10_PROFILE);
    expect(meta!.tags.personalDataDetected).toBe(true);
    expect(meta!.tags.originalCollectionContextDetected).toBe(true);
    expect(meta!.tags.futurePurposeDetected).toBe(true);
    expect(meta!.tags.marketingUseDetected).toBe(true);
    expect(meta!.tags.analyticsUseDetected).toBe(true);
    expect(meta!.tags.partnerImplicationDetected).toBe(true);
    expect(meta!.tags.purposeExpansionDetected).toBe(true);
    expect(meta!.tags.noticeQuestionRaised).toBe(true);
  });

  it("sets purposeExpansionDetected when collection context AND a future-purpose indicator are both present", () => {
    const meta = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for future marketing",
    );
    expect(meta!.tags.purposeExpansionDetected).toBe(true);
  });

  it("sets marketingUseDetected only when marketing wording is present", () => {
    const withMarketing = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for future marketing",
    );
    expect(withMarketing!.tags.marketingUseDetected).toBe(true);

    const withoutMarketing = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for analytics",
    );
    expect(withoutMarketing!.tags.marketingUseDetected).toBe(false);
  });

  it("sets analyticsUseDetected only when analytics wording is present", () => {
    const withAnalytics = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for analytics",
    );
    expect(withAnalytics!.tags.analyticsUseDetected).toBe(true);

    const withoutAnalytics = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for future marketing",
    );
    expect(withoutAnalytics!.tags.analyticsUseDetected).toBe(false);
  });

  it("sets partnerImplicationDetected only when partner/third-party wording appears", () => {
    const withPartner = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for partner recommendations",
    );
    expect(withPartner!.tags.partnerImplicationDetected).toBe(true);
    // Reviewer focus picks up the partner-specific item.
    expect(withPartner!.reviewerFocus).toContain("Partner-related use");

    const withoutPartner = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup for future marketing",
    );
    expect(withoutPartner!.tags.partnerImplicationDetected).toBe(false);
    expect(withoutPartner!.reviewerFocus).not.toContain("Partner-related use");
  });

  it("does not set unrelated tags when the corresponding wording is absent", () => {
    const meta = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "personal data collected for account setup",
    );
    expect(meta!.tags.marketingUseDetected).toBe(false);
    expect(meta!.tags.analyticsUseDetected).toBe(false);
    expect(meta!.tags.partnerImplicationDetected).toBe(false);
    // No future-purpose indicator → purposeExpansion stays false.
    expect(meta!.tags.purposeExpansionDetected).toBe(false);
  });

  it("populates detectedSignals from substrings actually present in matched text", () => {
    const meta = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "customer personal data collected for account setup for future marketing and partner recommendations",
    );
    const lower = meta!.detectedSignals.map((s) => s.toLowerCase());
    expect(lower).toContain("personal data");
    expect(lower).toContain("account setup");
    expect(lower).toContain("future marketing");
    expect(lower).toContain("partner recommendations");
    // No analytics phrase appears, so it must not be in signals.
    expect(lower).not.toContain("analytics");
  });
});

describe("parseFindingMetadata", () => {
  it("returns null for null", () => {
    expect(parseFindingMetadata(null)).toBeNull();
  });

  it("returns null for shape mismatch (defends against tampered JSON)", () => {
    expect(parseFindingMetadata({ profile: "SOMETHING_ELSE" })).toBeNull();
    expect(parseFindingMetadata({ profile: PDPL_ARTICLE_10_PROFILE })).toBeNull();
  });

  it("round-trips a valid extraction through the parser unchanged", () => {
    const meta = extractPdplArticle10PurposeChangeMetadata(
      PDPL_ARTICLE_10_RULE_ID,
      "customer personal data collected for account setup for future marketing",
    );
    const round = parseFindingMetadata(meta);
    expect(round).toEqual(meta);
  });
});

describe("TAG_LABELS", () => {
  it("covers all eight tags in a stable order", () => {
    expect(TAG_LABELS.map((t) => t.key)).toEqual([
      "personalDataDetected",
      "originalCollectionContextDetected",
      "futurePurposeDetected",
      "marketingUseDetected",
      "analyticsUseDetected",
      "partnerImplicationDetected",
      "purposeExpansionDetected",
      "noticeQuestionRaised",
    ]);
  });
});
