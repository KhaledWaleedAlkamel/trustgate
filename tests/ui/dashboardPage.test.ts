// Dashboard polish v1 — structural guarantees for app/(dashboard)/page.tsx.
// We do not invoke the page (its imports pull in Prisma transitively); the
// assertions here verify what the source itself does and does not do.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "dashboard",
  "page.tsx",
);

function read(): string {
  return fs.readFileSync(PAGE, "utf8");
}

describe("dashboard page — layering and org scoping", () => {
  it("does not import Prisma directly", () => {
    const src = read();
    expect(src).not.toMatch(/from\s+["']@prisma\/client["']/);
    expect(src).not.toMatch(/from\s+["']@\/lib\/db\/prisma["']/);
  });

  it("calls the recent-reviews and recent-audit read APIs through their feature services", () => {
    const src = read();
    expect(src).toMatch(/reviewsService\.listRecentForUser/);
    expect(src).toMatch(/auditService\.listRecentEnrichedForUser/);
  });

  it("requires a session before issuing any data calls (org scoping)", () => {
    const src = read();
    const userIdx = src.search(/requireUser\s*\(/);
    const listIdx = src.search(/listRecentForUser|listRecentEnrichedForUser/);
    expect(userIdx).toBeGreaterThan(-1);
    expect(listIdx).toBeGreaterThan(-1);
    expect(userIdx).toBeLessThan(listIdx);
  });
});

describe("dashboard page — placeholder cards replaced with live lists", () => {
  it("no longer contains the old placeholder copy", () => {
    const src = read();
    expect(src).not.toMatch(/will appear here once submitted/);
    expect(src).not.toMatch(/will surface here/);
  });

  it("renders the RecentReviewsList and RecentAuditList components", () => {
    const src = read();
    expect(src).toMatch(/<RecentReviewsList\b/);
    expect(src).toMatch(/<RecentAuditList\b/);
  });

  it("retains 'View all' affordances to the queue and audit pages", () => {
    const src = read();
    // The standalone /reviews list was removed; review affordances now point to
    // the approval queue (the remaining list of reviews to act on).
    expect(src).toMatch(/href=["']\/queue["']/);
    expect(src).toMatch(/href=["']\/audit["']/);
    expect(src).not.toMatch(/href=["']\/reviews["']/);
    const occurrences = src.match(/View all/g) ?? [];
    expect(occurrences.length).toBeGreaterThanOrEqual(2);
  });
});

describe("dashboard page — does not leak submitted content or AI metadata", () => {
  it("never references the inputText field on the page", () => {
    const src = read();
    expect(src).not.toMatch(/\binputText\b/);
  });

  it("never references raw prompt / completion fields on the page", () => {
    const src = read();
    expect(src).not.toMatch(/\bprompt\s*:/i);
    expect(src).not.toMatch(/\bcompletion\s*:/i);
    expect(src).not.toMatch(/rawPrompt|promptText|rawCompletion|completionText/);
  });
});

describe("dashboard page — wording boundaries", () => {
  it("does not include risky / banned phrases", () => {
    const src = read();
    expect(src).not.toMatch(/legal approval/i);
    expect(src).not.toMatch(/compliance certification/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/\bcertify\b/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });

  it("contains the safer dashboard wording", () => {
    const src = read();
    expect(src).toMatch(
      /does not publish, send, file, or authorize use/i,
    );
    expect(src).toMatch(
      /Source approval controls retrieval and citation eligibility only/i,
    );
    expect(src).toMatch(
      /pending a human reviewer.{0,20}internal decision/i,
    );
  });

  it("contains the honest empty-state copy via the list components", () => {
    // The empty-state strings live in the list components — verify they
    // exist in their respective source files so the page can rely on them.
    const reviewsList = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "components",
        "ui",
        "RecentReviewsList.tsx",
      ),
      "utf8",
    );
    const auditList = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "components",
        "ui",
        "RecentAuditList.tsx",
      ),
      "utf8",
    );
    expect(reviewsList).toMatch(/No recent reviews yet\./);
    expect(auditList).toMatch(/No recent audit events yet\./);
  });
});

describe("BoundaryNotice — wording boundaries", () => {
  it("does not include risky / banned phrases", () => {
    const src = fs.readFileSync(
      path.resolve(
        __dirname,
        "..",
        "..",
        "components",
        "ui",
        "BoundaryNotice.tsx",
      ),
      "utf8",
    );
    expect(src).not.toMatch(/legal approval/i);
    expect(src).not.toMatch(/compliance certification/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/\bcertify\b/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });
});
