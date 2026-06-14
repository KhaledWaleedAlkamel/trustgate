# Demo Verification

Run date: 2026-06-14  
Dev server: `http://localhost:3001` (`AI_MODE=mock npm run dev`; port 3000 was occupied)  
Screenshot folder: `docs/demo_screenshots/`

## Scenario Results

- ✅ Scenario 0 — Clean baseline: matches expected. Public Claims Review reached `READY_FOR_REVIEW`, shows `Risk Green`, `0 findings`, no escalation, and the human decision form is available.
- ✅ Scenario 1 — Public Claims / 100% compliant: matches expected. `NCA cybersecurity compliance claim needs evidence` fired as `REGULATORY_COMPLIANCE` / `RED` / escalation required, `Percentage without source` also fired as `AI_HALLUCINATION` / `YELLOW`, and an approved NCA ECC source unit citation is attached.
- ⚠️ Scenario 2 — Proposal / purpose change: mostly matches expected. `Personal data purpose change needs review` fired as `PRIVACY_CONFIDENTIALITY` / `RED` / escalation required, PDPL Article 10 citation is attached, the `Why this was flagged` metadata panel is populated, mock AI advisory shows executive summary, reviewer questions, and boundary notice, and the human decision was recorded. What is off: no visible `saferWording` recommendation appears in the mock AI advisory UI.
- ✅ Scenario 3 — AI Output / research + unsourced percent: matches expected. `Unsourced research reference` and `Percentage without source` fired as `AI_HALLUCINATION` / `YELLOW` / no escalation, mock AI advisory renders, and the AI claim chip shows `AI citation support: none attached`.

## Screenshots Captured

- `sources_start.png`
- `scenario0_new.png`
- `scenario0_created_before_analysis.png`
- `scenario0_after_analysis.png`
- `scenario0_decision_form.png`
- `scenario1_new.png`
- `scenario1_created_before_analysis.png`
- `scenario1_after_analysis.png`
- `scenario1_decision_form.png`
- `scenario2_new.png`
- `scenario2_created_before_analysis.png`
- `scenario2_after_analysis.png`
- `scenario2_after_ai.png`
- `scenario2_decision_form.png`
- `scenario2_decision_interaction.png`
- `scenario2_decision_recorded.png`
- `scenario3_new.png`
- `scenario3_created_before_analysis.png`
- `scenario3_after_analysis.png`
- `scenario3_after_ai.png`
- `scenario3_decision_form.png`
- `audit_end.png`
- `contact_sheet.png`

## Glitches / Warnings

- Scenario 2 mock AI advisory does not show a visible `saferWording` recommendation even though the rest of the advisory section renders.
- Scenario 2's long AI/advisory page makes the human decision panel tall; the `Record decision` button may require scrolling the right panel on smaller screens.

## Demo Blockers

- None found. The missing `saferWording` is a content/UI expectation gap, not a crash or flow blocker.

## Open Question For Manager

Should Scenario 2 be demoed with the missing `saferWording` caveat, or should the live demo avoid promising that field until the UI/provider output is tightened?
