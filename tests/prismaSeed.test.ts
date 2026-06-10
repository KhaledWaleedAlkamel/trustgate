// Structural guarantee for prisma/seed.ts.
//
// The DI-based seed modules (`features/sources/seed/ecommerceLaw.ts`,
// `features/reviews/seed/demoData.ts`) test cleanly against in-memory fakes
// because the fakes have no foreign-key constraints. Against real PostgreSQL
// they fail unless the orchestrator script upserts the demo Organization
// (parent of PolicySource via @relation onDelete: Cascade) and the demo User
// (parent of ReviewRequest.createdById and ApprovalRecord.reviewerId) first.
//
// This test reads the seed file as text and asserts the upserts are present
// and ordered before the dependent seed calls. We do not boot Prisma here —
// that would require a live DB. Source-level inspection is enough to catch
// the regression that hit the dev DB.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SEED_PATH = path.resolve(__dirname, "..", "prisma", "seed.ts");

function read(): string {
  return fs.readFileSync(SEED_PATH, "utf8");
}

function indexOfFirst(src: string, re: RegExp): number {
  const m = re.exec(src);
  return m ? m.index : -1;
}

describe("prisma/seed.ts — tenancy upserts present", () => {
  it("upserts an Organization", () => {
    expect(read()).toMatch(/prisma\.organization\.upsert\s*\(/);
  });

  it("upserts a User", () => {
    expect(read()).toMatch(/prisma\.user\.upsert\s*\(/);
  });

  it("uses the canonical demo-id constants the dev session expects", () => {
    const src = read();
    // The seed must reference the same identifier constants the in-memory
    // demo modules use, so the upsert IDs and the seed payload IDs cannot
    // drift apart.
    expect(src).toMatch(/DEMO_ORGANIZATION_ID/);
    expect(src).toMatch(/DEMO_USER_ID/);
    // And those constants must resolve to the same values the dev session
    // hardcodes (lib/auth/session.ts). Import them and check at runtime
    // instead of greppping for literals, which the orchestrator does not
    // and should not duplicate.
    return import("@/features/reviews/seed/demoData").then((mod) => {
      expect(mod.DEMO_ORGANIZATION_ID).toBe("dev-org-1");
      expect(mod.DEMO_USER_ID).toBe("dev-user-1");
    });
  });
});

describe("prisma/seed.ts — order of operations", () => {
  it("upserts the Organization before seeding the ECL source corpus", () => {
    const src = read();
    const orgIdx = indexOfFirst(src, /prisma\.organization\.upsert\s*\(/);
    const eclIdx = indexOfFirst(src, /seedECommerceLaw\s*\(/);
    expect(orgIdx).toBeGreaterThanOrEqual(0);
    expect(eclIdx).toBeGreaterThanOrEqual(0);
    expect(orgIdx).toBeLessThan(eclIdx);
  });

  it("upserts the User before seeding demo reviews", () => {
    const src = read();
    const userIdx = indexOfFirst(src, /prisma\.user\.upsert\s*\(/);
    const demoIdx = indexOfFirst(src, /seedDemoReviews\s*\(/);
    expect(userIdx).toBeGreaterThanOrEqual(0);
    expect(demoIdx).toBeGreaterThanOrEqual(0);
    expect(userIdx).toBeLessThan(demoIdx);
  });
});

describe("prisma/seed.ts — idempotency primitives", () => {
  it("uses upsert (not create) for Organization and User so re-runs do not duplicate", () => {
    const src = read();
    // We do not forbid prisma.organization.create elsewhere in the file; we
    // only require that the *demo* upserts use upsert specifically.
    expect(src).toMatch(/prisma\.organization\.upsert/);
    expect(src).toMatch(/prisma\.user\.upsert/);
  });
});

describe("prisma/seed.ts — does not call AI or external action", () => {
  it("does not reference an AI provider, fetch, or any external send path", () => {
    const src = read();
    expect(src).not.toMatch(/@\/features\/ai-review/);
    expect(src).not.toMatch(/openai|anthropic|@ai-sdk/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("does not write a PromptRun", () => {
    const src = read();
    expect(src).not.toMatch(/promptRun/i);
  });
});
