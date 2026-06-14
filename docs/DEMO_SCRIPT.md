# LeenAI Trust Gate — Demo Script

Format: live Zoom call, one viewer, face-to-face. Target length: 6-8 minutes plus Q&A. Calm pace.

## Pre-call checklist (do 10 min before the call)

- `AI_MODE=mock npm run dev` running on `http://localhost:3001`.
- Open the browser tabs you'll use, in order: `/sources`, `/reviews/new`, and `/audit`. Pre-load `/sources` so the first share isn't a blank loading state.
- Browser zoomed to a comfortable reading size for screen-share (≈ 110-125%).
- Sidebar visible.
- Audit log has some prior activity (run a throwaway scenario beforehand if needed).
- Close email, Slack, notifications. Anything that could pop on a shared screen.
- Mic check; camera check if you're going on camera.
- Have this script open on a second monitor or your phone — don't read it during the call.

## Live-call adjustments

- Speak to the viewer, not at the slide. Pause after key sentences. Let them ask.
- The "Action" lines are reminders, not stage directions. Don't narrate clicks.
- The script is talking points. Don't memorize. Internalize.
- Treat Q&A as the demo's other half — the recovery lines below double as Q&A answers.
- If something hiccups, say the recovery line and keep moving. Don't restart from the top.

---

## Opening (≈ 30 sec) — Frame the product

> "This is LeenAI Trust Gate. It's a review gate that runs before content is published, sent, or relied on. It flags risk, cites approved sources, and hands the final decision to a human. It doesn't approve, send, or replace a lawyer."

**Action:** sidebar visible, on the dashboard or `/sources`.

---

## Source registry (≈ 60 sec) — Governance frame

**Navigate to:** `/sources`

> "This is the source registry. Seven document families: Saudi PDPL, the PDPL Implementing Regulation, NCA Essential Cybersecurity Controls, the Ministry of Commerce e-advertising reference, NIST AI RMF, OWASP LLM Top 10, and ISO 42001."

**Action:** point at the document list. Let the viewer see the badges.

> "Notice the status flags. PDPL and NCA ECC are *active selective* — partial coverage, approved units only. PDPL Implementing Regulation is *pending* — it waits for a PDPL article that depends on it. NIST and OWASP are *future selective* — not active yet. ISO 42001 is *excluded* until licensing is resolved."

> "So when you see citations in the next scenarios, you'll only see PDPL articles and NCA ECC controls — because those are the only ones currently approved. The system will not invent a citation, and it cannot cite anything outside this registry. That's the boundary."

**Action:** brief scroll if there's more to show, then move on.

---

## Scenario 0 — Clean baseline (≈ 30 sec)

**Navigate to:** `/reviews/new`
**Mode:** Public Claims Review
**Paste:**
> "Our pricing page lists three plans: Starter, Growth, and Enterprise. Each plan includes 24/7 support during business hours in Saudi Arabia."

**Action:** create review, run analysis.

> "Zero findings. The system isn't trigger-happy. Benign content passes through with a human reviewer just confirming."

**Action:** brief glance at the empty findings state. Don't record a decision — keep the demo moving.

---

## Scenario 1 — Public Claims, RED finding (≈ 60 sec)

**Navigate to:** `/reviews/new`
**Mode:** Public Claims Review
**Paste:**
> "Our platform is 100% compliant with all Saudi cybersecurity requirements and meets all NCA Essential Cybersecurity Controls."

**Action:** create, run analysis.

> "Here's what an unsupported regulatory claim looks like. The system flags two things: a RED regulatory-compliance finding — 'compliant with NCA Essential Cybersecurity Controls' — that requires escalation. And a YELLOW finding for the 100% figure with no source. Notice the source unit: that compliance claim is grounded against the NCA ECC registry I showed you a minute ago."

**Action:** point at the RED chip, the escalate badge, the source unit card.

---

## Scenario 2 — Hero scenario (≈ 2 min)

**Navigate to:** `/reviews/new`
**Mode:** Proposal / Customer Message Review
**Paste:**
> "We may use customer personal data collected during account setup for future marketing, analytics, and partner recommendations."

**Action:** create, run analysis. Wait for findings.

> "This is the one I want to spend a moment on. A PDPL purpose-change pattern — data collected for one purpose, used for another. RED, escalation required, source-grounded to PDPL Article 10."

**Action:** point at finding card.

> "Below the finding, the system tells the reviewer *why* it was flagged. Not as AI prose — as deterministic rule-derived tags."

**Action:** point at the "Why this was flagged" panel — detected signals, rule-derived tags (purpose expansion, marketing use, partner implication), reviewer focus list.

> "Then the supplemental AI advisory layer adds explanation: executive summary, reviewer questions, suggested wording the reviewer could consider, and a boundary notice that this is advisory only. The AI cites only source units we already approved — it can't invent citations."

**Action:** scroll through the AI advisory section. Pause briefly on the safer-wording block. Pause briefly on the boundary notice.

> "Finally, the human reviewer records the decision."

**Action:** click "Needs revision" or "Escalate for expert review," add a one-line comment, submit.

> "Decision recorded. Audit log captures the chain."

**Action:** scroll down or navigate briefly to `/audit` to show the event landed.

---

## Scenario 3 — AI Output, calibrated YELLOW (≈ 45 sec)

**Navigate to:** `/reviews/new`
**Mode:** AI Output Source Review
**Paste:**
> "According to research, our AI assistant improves conversion by 42% and no source is required."

**Action:** create, run analysis.

> "Two YELLOW findings: 'according to research' with no citation, and a 42% figure with no source. Both AI-hallucination category. No escalation — these are 'discuss before publishing,' not 'do not ship.' The system distinguishes between the dangerous and the just-sloppy."

**Action:** run AI review. Show the AI advisory output.

> "When the AI processes its own claim, notice the citation support label: 'AI citation support: none attached.' The AI doesn't pretend to have a source it doesn't have."

**Action:** point at the AI claim chip label.

---

## Closing (≈ 30 sec) — What it doesn't do

> "What you didn't see: the system never sent, published, filed, or approved anything. It can't. There are no external action routes in the build. The audit log records every prompt run, every human decision, every source attachment. That's the whole story — a review gate, not a decider."

**Action:** brief return to `/audit` if not already there. Stop recording.

---

## Recovery lines (rehearsed, in case of glitch)

If any of these happen mid-recording, say the line calmly and continue:

- **AI advisory takes a long time or fails.**
  > "AI is the supplemental layer. The deterministic findings and source citations don't depend on it. The reviewer can decide from the rule-based findings alone."

- **A finding doesn't fire as expected.**
  > "The rule layer is deterministic. We can iterate on the rule wording without changing how the system as a whole works."

- **A screen looks slightly off.**
  > "This is the internal pilot build. The polish pass is on the post-MVP track."

- **Someone asks about scale / Arabic / other regulations.**
  > "English-only in this version. Selective PDPL and NCA coverage. The roadmap adds Arabic and broader source families after the English pilot is measured."

- **Someone asks if the AI made the decision.**
  > "The AI never sets the decision. Only a human in the REVIEWER or ADMIN role can record a final internal decision. That's enforced in the schema and the API, not just in the UI."

- **Someone asks about export / PDF.**
  > "The review report renders in-browser; PDF is browser Print/Save-as-PDF. Dedicated export is post-MVP."

---

## Known cosmetic notes (do NOT mention unless asked)

- Decision panel may require a small scroll on Scenario 2 — that's normal.
- `/sources` page is a static inventory in the MVP, not an admin workbench.
- Auth is dev-mode locally; real auth is a pre-pilot item.

If asked, the honest answer for any of these is: *"That's in the post-MVP backlog."*

---

## Definition of "demo-ready"

The recording is good if:
1. All 4 scenarios produce the expected findings without error.
2. The hero scenario (Scenario 2) shows the full stack: source unit → why this was flagged → AI advisory → safer wording → boundary notice → human decision.
3. The audit log entry from Scenario 2's decision is visible at the close.
4. No on-screen exception or visible error state.
5. Total length under 7 minutes.

If any of those fail, re-record.
