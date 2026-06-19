# Next-Session Handoff — UX / UI focus

Self-contained pickup notes for a fresh session. The next session's aim is
**more UX/UI work**. This file is the "what now + how the design system works."
Older product history lives in [PROJECT_CHECKPOINT.md](PROJECT_CHECKPOINT.md).

## First actions (orient in ~2 minutes)

```bash
npm test            # expect 804 passing
npm run typecheck   # clean
npm run build       # passes (11 routes)
npm run dev         # uses .env.local DeepSeek for the AI-review step (NOT mock)
```

- The dev server's **first `/review` request is slow (~15–20s)**: it loads the
  on-device embedding model once, then is fast.
- After a route change, restart `npm run dev` and/or `rm -rf .next` (stale
  `.next/types` reference moved files).
- **Verify visually with the `preview_*` tools** (preview_start / preview_eval /
  preview_screenshot / preview_fill / preview_click), never raw Bash servers.
  The dev server already runs on :3000; preview auto-picks another port.

## The app in one paragraph

LeenAI **Trust Gate** — a pre-publication/pre-commitment **review-support** gate
for Saudi regulatory frameworks (PDPL, PDPL Implementing Regulation, NCA ECC,
E-Commerce Law, SDAIA GenAI Guidelines — **5 live docs, 151 retrievable units**).
Paste an ad/announcement → semantic retrieval finds relevant articles → grounded
AI advisory (DeepSeek) → a **human** records the final internal decision. Advisory
only; never publishes/authorizes. Dark-glass aesthetic, RTL-ready.

## Routing map (CHANGED a lot this session — read this)

| Route | File | Notes |
|---|---|---|
| `/` | `app/(landing)/page.tsx` + `(landing)/layout.tsx` | **Home = the Introduction/landing.** Full-bleed marketing page **with the sidebar** (not standalone). Its own animated top nav panel. |
| `/review` | `app/(dashboard)/review/page.tsx` | **The connector.** Paste text → retrieval rails + AI advisory. Has the "Save as a review record" form (optional title) that creates a persistent review. **All "New review" CTAs point here.** (was `/demo`, before that `/`.) |
| `/dashboard` | `app/(dashboard)/dashboard/page.tsx` | metrics + recent reviews + recent audit (live). |
| `/queue` | `app/(dashboard)/queue/page.tsx` | approval queue (READY_FOR_REVIEW reviews). |
| `/sources` | `app/(dashboard)/sources/page.tsx` | live corpus + inventory + coverage, all **horizontal rails**. |
| `/audit` | `app/(dashboard)/audit/page.tsx` | audit log table. |
| `/reviews/[id]` | `app/(dashboard)/reviews/[id]/page.tsx` | **review detail** — 3-column (submitted / advisory findings / decision). Redesigned for calm (de-ambered, fewer borders). |
| `/reviews/[id]/report` | …/report/page.tsx | printable report (⚠ print CSS is a known follow-up — it's light text on a white print bg). |
| `/reviews/new` | `app/(dashboard)/reviews/new/page.tsx` | **orphaned** detailed form (title/mode/audience/risk). Still works; no longer linked. Candidate to fold into `/review` or delete. |

Removed this session: `/welcome` (→ became `/`), `/demo` (→ `/review`), `/reviews`
(the list — redundant). The dead `components/layout/Nav.tsx` was deleted.

**Sidebar** (`components/layout/Sidebar.tsx`): Home `/` · Review `/review` ·
Dashboard `/dashboard` · Approval queue `/queue` ‖ Source units `/sources` ·
Audit log `/audit`, plus a bottom **gradient "+ New review" CTA → `/review`**.
Active item = vivid cyan→blue gradient pill; per-item icons; sticky `h-dvh`.

## Design system (everything is in `app/globals.css`)

Dark-glass cockpit. Reuse these utilities — don't invent parallel ones.

- **Surfaces:** `tg-glass`, `tg-glass-soft`, `tg-page-dark`, `tg-grid`,
  `tg-edge-top`/`tg-edge-bottom`.
- **Buttons/chips:** `tg-btn-primary` (light gradient on dark), `tg-btn-ghost`,
  `tg-chip-active/pending/planned/ref`, `tg-sev-red/yellow/green` (severity;
  colors come from `--tg-sev-*` CSS vars — single source of truth).
- **Motion:** `tg-fade-up` + `tg-delay-1..6` (entrance stagger), `tg-hover-lift`
  (now lifts **and scales 1.015** on hover), `tg-pulse-soft`, `tg-rail-draw`,
  `tg-nav-reveal`/`tg-nav-leaving` (the landing top-nav stretch-in / slide-out).
- **Type:** `--font-sans` + `--font-arabic` (per-glyph Arabic fallback, no
  webfont fetch), `tg-tabular` (tabular nums).
- **All motion respects `prefers-reduced-motion`** (one block at the bottom of
  globals.css — add new animations to that list).

### Key UX patterns (reuse these)

1. **Horizontal card rails** — the house style for "lots of info, little space."
   `<div className="tg-scroll-rail flex snap-x snap-mandatory gap-3 overflow-x-auto py-2">`
   with cards `w-[NNNpx] shrink-0 snap-start flex-col` (+ `mt-auto` to pin a
   footer). **`tg-scroll-rail` forces horizontal-only scroll (overflow-y hidden)**
   — never a vertical scrollbar inside a rail; `py-2` gives room for the hover
   lift. Used on: landing (workflow/coverage), `/review` (article + findings),
   `/sources` (corpus/inventory/coverage chips).
2. **Scroll-reveal** — `app/layout.tsx` sets `sr-on` on `<html>` before paint;
   `components/layout/ScrollReveal.tsx` (mounted on the landing) toggles
   `.tg-reveal-in` on `.tg-fade-up` blocks as they enter/leave the viewport
   (re-animates on scroll up/down). Globals: `.sr-on .tg-fade-up { … }`.
3. **Landing top nav** — `components/layout/LandingTopNav.tsx` (client): stretch-in
   on mount, slide-up + fade on ANY navigation away (capture-phase click intercept).
4. **Async-pending buttons** — `components/review/RunAIReviewButton.tsx` uses
   `useTransition` so a slow server round-trip shows an animated spinner
   ("Running AI review…") that resolves to a green "completed" state. Good
   template for any other slow action (e.g. the detail page's "Run AI review").
5. **RTL** — logical CSS only (`ms/me`, `ps/pe`, `start/end`, `border-s/e`,
   `text-start/end`). A `dir` dev toggle (`components/dev/DirToggle.tsx`, dev-only)
   flips the doc. `dir="auto"` on any user-content echo.

## Test guards that constrain UI (don't break these)

UI tests are mostly **static source assertions** (read the file, regex). If you
restructure, you may need to update them — they encode intentional invariants:

- `tests/ui/rtl.test.ts` — **RTL guard**: a list of ~26 "converted" files must
  contain **zero physical-direction classes** (`ml-/pr-/border-r/left-/text-right/
  rounded-l…`). Add any new converted file to `RTL_READY_FILES`.
- `tests/ui/reviewDetailExposure.test.ts` — pins ~30 strings/structures on the
  review-detail page (security + wording). Redesign visuals freely, but keep the
  copy/logic strings.
- `tests/ui/copy.test.ts` (the `/dashboard` page), `tests/ui/introPage.test.ts`
  (landing structure/CTAs/sidebar), `tests/ui/nav.test.ts` (sidebar labels/hrefs),
  `tests/ui/sourcePage.test.ts` (5 sources + PDPL/NCA coverage strings),
  `tests/product-readiness.test.ts` (route files exist + sidebar hrefs + sources
  page is live-aligned), `tests/architecture.test.ts` (pages stay thin; fastembed
  stays out of the import graph; the rule/AI attach path keeps no demo floor).
- Banned wording (checked in several tests): no "legal opinion / certified
  compliant / automatic approval / auto-approval / chunk". Use "source unit",
  "advisory", "human decision", "retrieval/citation eligibility only".

## Data / connectivity (so UI changes stay truthful)

- All dashboard pages are `force-dynamic` + DB-backed → they reflect new data on
  navigation. Creating a review (via `/review`'s "Submit for review" or
  `/reviews/new`) **auto-analyzes** it (`features/reviews/actions.ts`), so it
  immediately appears in queue + dashboard + audit. Verified end-to-end.
- **Reset the transactional data** (start fresh) any time:
  `npm run db:reset:transactional` (clears audit + reviews; keeps the source corpus).

## Backup / restore (LOCAL branches — no git remote)

| Branch | State |
|---|---|
| `backup/ux-session-end` | **this handoff's commit** — full UX overhaul, 804 green |
| `backup/ui-overhaul-stable` | mid-overhaul checkpoint (commit 7a99edb) |
| `backup/mvp-stable-pre-ui-arabic` | pre-UI MVP |

⚠ No remote = branches survive bad edits but NOT disk loss.

## Open UX / UI directions (menu for next session)

- **Review-detail density** — the findings column can still collapse "why
  flagged / source units" into an expandable detail to cut density further.
- **`/reviews/new`** — fold its richer fields (mode/audience/risk) into `/review`,
  or delete the orphan. (User leaned toward `/review` as the single entry.)
- **Print styles** for the review report (`components/ui/ReviewReport.tsx`) — a
  background-task chip was filed earlier.
- **Palette decision** — nav uses **blue/cyan**, content accents use **emerald**.
  Decide whether to unify or keep nav as the one blue accent.
- **i18n scaffold** — `lib/i18n/strings.ts` exists (English dict). Arabic is still
  **input-only** scope (paste Arabic → mirror via `dir="auto"`); full Arabic UI
  chrome was deferred. The multilingual embedder reference lives on branch
  `backup/realflow-arabic-wip` if Arabic retrieval is ever revisited.
- **Mobile** — the sidebar is `hidden md:flex`; there is no mobile drawer yet.
