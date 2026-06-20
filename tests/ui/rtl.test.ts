import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

// Files that have been swept for RTL readiness. They must render correctly
// under both dir="ltr" and dir="rtl", so they may only use *logical* Tailwind
// utilities (ps-/pe-, ms-/me-, start-/end-, border-s/border-e, text-start/end,
// rounded-s/rounded-e). Physical left/right utilities break the mirror.
//
// Grow this list as each page/component is converted — the whole point is that
// a converted file can never silently regress to a physical-direction class.
const RTL_READY_FILES = [
  // Shell + document
  "app/layout.tsx",
  "app/(dashboard)/layout.tsx",
  "app/(landing)/page.tsx",
  "components/layout/Sidebar.tsx",
  "components/layout/Header.tsx",
  "components/layout/MobileNav.tsx",
  "components/layout/LandingTopNav.tsx",
  // Shared UI components
  "components/ui/Card.tsx",
  "components/ui/PageHeader.tsx",
  "components/ui/StatCard.tsx",
  "components/ui/SeverityBadge.tsx",
  "components/ui/BoundaryNotice.tsx",
  "components/ui/AuditLogTable.tsx",
  "components/ui/RecentReviewsList.tsx",
  "components/ui/RecentAuditList.tsx",
  "components/ui/ApprovalDecisionForm.tsx",
  "components/ui/ReviewReport.tsx",
  // Pages
  "app/(dashboard)/review/page.tsx",
  "app/(dashboard)/dashboard/page.tsx",
  "app/(dashboard)/reviews/new/page.tsx",
  "app/(dashboard)/reviews/[id]/page.tsx",
  "app/(dashboard)/reviews/[id]/report/page.tsx",
  "app/(dashboard)/queue/page.tsx",
  "app/(dashboard)/sources/page.tsx",
  "app/(dashboard)/audit/page.tsx",
];

// Physical-direction Tailwind utilities that have a logical equivalent. Each
// pattern is anchored so it only matches the real utility, not look-alike
// tokens (e.g. `border-rose-200`, `rounded-lg`, `tracking-…`).
const PHYSICAL_PATTERNS: { name: string; re: RegExp }[] = [
  { name: "ml-/mr-/pl-/pr- (use ms-/me-/ps-/pe-)", re: /\b[mp][lr]-(?:\d|px|auto|\[)/ },
  { name: "border-l/border-r (use border-s/border-e)", re: /\bborder-[lr](?![a-z])/ },
  { name: "left-/right- inset (use start-/end-)", re: /\b(?:left|right)-(?:\d|px|auto|full|\[|1\/)/ },
  { name: "text-left/text-right (use text-start/text-end)", re: /\btext-(?:left|right)\b/ },
  { name: "rounded-l/rounded-r (use rounded-s/rounded-e)", re: /\brounded-[lr](?![a-z])/ },
];

describe("RTL readiness", () => {
  it("the document shell sets a dir attribute so Arabic content can mirror", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toMatch(/<html[^>]*\bdir=/);
  });

  it("an Arabic font fallback is wired so pasted Arabic renders in a real face", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/--font-arabic/);
  });

  it("the front-door input accepts mixed direction (dir=\"auto\") for Arabic paste", () => {
    const page = read("app/(dashboard)/review/page.tsx");
    expect(page).toMatch(/dir=["']auto["']/);
  });

  it("converted files use only logical (not physical) direction utilities", () => {
    const offenders: string[] = [];
    for (const rel of RTL_READY_FILES) {
      const text = read(rel);
      for (const { name, re } of PHYSICAL_PATTERNS) {
        if (re.test(text)) offenders.push(`${rel}: ${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
