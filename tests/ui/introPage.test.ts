// Structural guarantees for the Trust Gate intro/onboarding page.
// We do not render the page (its layout pulls Prisma transitively); these
// assertions verify what the source itself does and does not contain.

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const PAGE = path.resolve(
  __dirname,
  "..",
  "..",
  "app",
  "(dashboard)",
  "page.tsx",
);

const SIDEBAR = path.resolve(
  __dirname,
  "..",
  "..",
  "components",
  "layout",
  "Sidebar.tsx",
);

function read(p: string): string {
  return fs.readFileSync(p, "utf8");
}

describe("intro page — structure and CTAs", () => {
  it("exports a default page component", () => {
    expect(read(PAGE)).toMatch(/export\s+default\s+function\s+IntroPage/);
  });

  it("contains the hero headline and subtitle", () => {
    const src = read(PAGE);
    expect(src).toMatch(
      /Review risky wording before it becomes a commitment\./,
    );
    expect(src).toMatch(/keep the final decision with a human reviewer/i);
  });

  it("contains the five workflow steps", () => {
    const src = read(PAGE);
    expect(src).toMatch(/Submit content for review/);
    expect(src).toMatch(/detects risk signals/i);
    expect(src).toMatch(/link to approved source units/i);
    expect(src).toMatch(/checks findings and sources/i);
    expect(src).toMatch(/records an internal decision/i);
  });

  it("links to the three CTAs: new review, queue, sources", () => {
    const src = read(PAGE);
    expect(src).toMatch(/href=["']\/reviews\/new["']/);
    expect(src).toMatch(/href=["']\/queue["']/);
    expect(src).toMatch(/href=["']\/sources["']/);
  });

  it("renders the BoundaryNotice", () => {
    expect(read(PAGE)).toMatch(/<BoundaryNotice\b/);
  });
});

describe("intro page — wording boundaries", () => {
  it("does not include risky / banned phrases", () => {
    const src = read(PAGE);
    expect(src).not.toMatch(/legal approval/i);
    expect(src).not.toMatch(/compliance certification/i);
    expect(src).not.toMatch(/legal opinion/i);
    expect(src).not.toMatch(/\bcertify\b/i);
    expect(src).not.toMatch(/automatic approval/i);
    expect(src).not.toMatch(/\bchunk(s|ed|ing)?\b/i);
  });

  it("uses safe wording about advisory scope and human reviewers", () => {
    const src = read(PAGE);
    expect(src).toMatch(/advisory/i);
    expect(src).toMatch(/pending\s+(a\s+)?human/i);
    expect(src).toMatch(
      /does not publish, send, file, or authorize external use/i,
    );
  });

  it("uses 'source unit', not 'chunk'", () => {
    expect(read(PAGE)).toMatch(/source unit/i);
  });

  it("disclaims legal advice and final decisions", () => {
    const src = read(PAGE);
    expect(src).toMatch(/does not provide legal advice/i);
    expect(src).toMatch(/does not let AI or rules make the final decision/i);
  });
});

describe("intro page — backend boundaries", () => {
  it("does not import Prisma directly", () => {
    const src = read(PAGE);
    expect(src).not.toMatch(/from\s+["']@prisma\/client["']/);
    expect(src).not.toMatch(/from\s+["']@\/lib\/db\/prisma["']/);
  });

  it("does not import an AI provider or call fetch()", () => {
    const src = read(PAGE);
    expect(src).not.toMatch(/openai|anthropic|deepseek|@ai-sdk|@google\/generative/i);
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });
});

describe("sidebar — exposes the intro page", () => {
  it("links to the root intro route and lists Introduction first", () => {
    const src = read(SIDEBAR);
    expect(src).toMatch(/href:\s*["']\/["'],\s*label:\s*["']Introduction["']/);
    const introIdx = src.indexOf("Introduction");
    const dashIdx = src.indexOf("Dashboard");
    expect(introIdx).toBeGreaterThan(-1);
    expect(dashIdx).toBeGreaterThan(-1);
    expect(introIdx).toBeLessThan(dashIdx);
  });
});
