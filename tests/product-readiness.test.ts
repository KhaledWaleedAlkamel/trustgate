import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("Trust Gate product readiness audit", () => {
  it("has the expected pilot/demo routes and sidebar links", () => {
    for (const routeFile of [
      "app/(landing)/page.tsx",
      "app/(dashboard)/review/page.tsx",
      "app/(dashboard)/dashboard/page.tsx",
      "app/(dashboard)/reviews/new/page.tsx",
      "app/(dashboard)/reviews/[id]/page.tsx",
      "app/(dashboard)/queue/page.tsx",
      "app/(dashboard)/sources/page.tsx",
      "app/(dashboard)/audit/page.tsx",
    ]) {
      expect(exists(routeFile), `${routeFile} should exist`).toBe(true);
    }

    const sidebar = read("components/layout/Sidebar.tsx");
    // /reviews/new is intentionally not in the sidebar (the Review demo at / is
    // the primary entry); the route file still exists and is checked above.
    for (const href of [
      "/",
      "/review",
      "/dashboard",
      "/queue",
      "/sources",
      "/audit",
    ]) {
      expect(sidebar).toContain(`href: "${href}"`);
    }
    expect(sidebar).toMatch(/Source units/);
    expect(sidebar).toMatch(/Audit log/);
  });

  it("keeps visible polished pages free from stale approval wording", () => {
    const files = [
      "app/(landing)/page.tsx",
      "app/(dashboard)/review/page.tsx",
      "app/(dashboard)/dashboard/page.tsx",
      "app/(dashboard)/reviews/new/page.tsx",
      "app/(dashboard)/reviews/[id]/page.tsx",
      "app/(dashboard)/queue/page.tsx",
      "app/(dashboard)/sources/page.tsx",
      "app/(dashboard)/audit/page.tsx",
    ];
    const banned = /legal opinion|certified compliant|automatic approval|auto-approval|\bchunk(s|ed|ing)?\b/i;

    for (const file of files) {
      expect(read(file), `${file} should avoid stale wording`).not.toMatch(banned);
    }
  });

  it("keeps the sources page aligned to the live 5-source corpus (all active)", () => {
    // The sources page now reflects the LIVE ingested corpus (read from the DB)
    // rather than the earlier 7-source planning plan. All five ingested sources
    // are active; retired/not-ingested packages (pending/future/excluded) are
    // gone. The planning docs are kept as historical/forward-looking records,
    // so the page intentionally no longer mirrors them.
    const sourcePage = read("app/(dashboard)/sources/page.tsx");

    for (const name of [
      "Personal Data Protection Law (PDPL)",
      "PDPL Implementing Regulation",
      "Essential Cybersecurity Controls (ECC-2:2024)",
      "Saudi E-Commerce Law",
      "Generative AI Guidelines for Public (SDAIA)",
    ]) {
      expect(sourcePage).toContain(name);
    }
    expect(sourcePage).not.toMatch(/PENDING_DEPENDENCY|FUTURE_SELECTIVE|EXCLUDED/);

    expect(exists("docs/SOURCE_INVENTORY.md")).toBe(true);
    expect(exists("docs/PROJECT_CHECKPOINT.md")).toBe(true);
  });

  it("keeps pilot demo script aligned to the tested scenario source units", () => {
    const demo = read("docs/PILOT_DEMO_SCRIPT.md");

    for (const expected of [
      "PDPL_ARTICLE_10_COLLECTION_PURPOSE_LIMITATION",
      "PDPL_ARTICLE_13_NOTICE_AT_COLLECTION",
      "PDPL_ARTICLE_20_BREACH_NOTIFICATION",
      "NCA_ECC_2_2_IDENTITY_ACCESS_MANAGEMENT",
      "NCA_ECC_2_13_INCIDENT_THREAT_MANAGEMENT",
      "NCA_ECC_4_1_THIRD_PARTY_CYBERSECURITY",
    ]) {
      expect(demo).toContain(expected);
    }
    expect(demo).toMatch(/final internal decision/i);
    expect(demo).toMatch(/retrieval\/citation eligibility/i);
  });
});
