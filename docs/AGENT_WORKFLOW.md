# Agent Workflow

This guide describes safe use of Codex, Claude, and ChatGPT on Trust Gate.
It is a project workflow document, not a product specification.

Trust Gate is a pre-publication and pre-commitment review system. It produces
advisory findings only. Human reviewers record the final internal decision.

---

## 1. One Agent at a Time

Use one coding agent per worktree at a time.

Do not ask Codex and Claude to edit the same branch or same files in parallel.
Parallel agents make it hard to tell which change introduced a bug and increase
the risk of overwriting work.

Recommended pattern:

1. Pick one agent for the task.
2. Let that agent finish implementation and verification.
3. Review the diff.
4. Commit.
5. Start the next task with a clean worktree.

---

## 2. Clean Worktree Rule

Before any code or documentation edit, run:

```sh
git status --short
```

If the worktree is not clean, stop and decide what to do with existing changes
before starting new work. Do not silently build on top of unrelated edits.

Acceptable exceptions:

- The user explicitly says to continue from the dirty state.
- The dirty files are known to be part of the current task.
- The task is purely investigative and will not edit files.

---

## 3. One Task Equals One Commit

Keep each task narrow and commit it by itself.

Good commits are easy to review and easy to revert. Avoid combining unrelated
changes such as source retrieval behavior, UI copy, seed updates, and docs
cleanup in one commit.

If a task reveals a separate bug, write it down and handle it in a later task
unless it blocks the current task.

---

## 4. Required Project Boundaries

Every agent must preserve these Trust Gate boundaries:

- Trust Gate is advisory only.
- Human reviewer alone records `finalDecision`.
- No legal advice.
- No automatic approval.
- No send, publish, file, submit, or external commit routes.
- No real AI provider unless explicitly requested.
- No PDF upload or source workbench unless explicitly requested.
- Source approval means retrieval/citation eligibility only.
- Use "source unit," "source passage," "citation unit," or "approved excerpt."
- Do not use the source-ingestion-banned term for source units.
- Do not present demo/draft sources as official.
- DEMO/DRAFT sources must not be used as production authority.
- `app/` should stay thin and avoid direct Prisma imports.
- Do not change schema or run migrations unless the task explicitly asks for it.

When in doubt, choose the safer interpretation and keep the change smaller.

---

## 5. What Codex Is Good For

Use Codex for implementation work inside the repository:

- Reading project structure and tracing service/repository flows.
- Writing focused tests before implementation.
- Making scoped code changes.
- Updating docs that directly follow from code behavior.
- Running verification commands and summarizing results.
- Checking architecture constraints such as thin `app/` pages and repository
  ownership of Prisma access.

Codex should be given precise constraints, expected behavior, and verification
commands. It should not be asked to make broad product decisions without a
clear brief.

---

## 6. What Claude Is Good For

Use Claude for broad review, critique, and language-heavy work:

- Reviewing architecture maps and product boundary language.
- Finding ambiguity in policies, runbooks, and source profiles.
- Drafting or improving long-form docs.
- Comparing alternatives before implementation.
- Reviewing generated diffs for product-risk framing.

Claude should not edit the same worktree while Codex is actively editing it.
If Claude proposes changes, convert them into a focused task for one coding
agent.

---

## 7. What ChatGPT Is Used For

Use ChatGPT as a planning and thinking partner:

- Clarifying product intent before a coding task.
- Turning rough requirements into a concise implementation brief.
- Drafting acceptance criteria.
- Summarizing tradeoffs for humans.
- Preparing review checklists for Codex or Claude.

ChatGPT output should be treated as guidance, not as verified project state.
Before acting on it, inspect the repository and current docs.

---

## 8. Required Command Checks

Use the narrowest checks that prove the task.

For code changes, normally run:

```sh
npm test
npm run typecheck
npm run lint
```

For docs-only changes, run docs checks if present:

```sh
npx vitest run tests/docs.test.ts tests/scope-file.test.ts
```

For Prisma/schema work, only when explicitly requested:

```sh
npm run typecheck
npm test
```

Do not run migrations unless the task explicitly requires migrations.

---

## 9. Commit Message Guidance

Use short, specific commit messages.

Recommended format:

```text
scope: concise change summary
```

Examples:

```text
docs: add agent workflow guardrails
sources: block demo sources in production retrieval
reviews: tighten analysis status guard
```

The commit body, when needed, should explain:

- Why the change was needed.
- Which boundary it protects.
- Which verification commands passed.

Do not use commit messages that imply legal approval, production readiness, or
external authorization unless that is literally what was delivered and reviewed.

---

## 10. Stop Conditions

Stop and ask for direction when any of these happen:

- The worktree is dirty and the user did not authorize building on it.
- The task would require a schema change or migration that was not requested.
- The task would add a real AI provider.
- The task would add PDF upload, source ingestion UI, or a source workbench.
- The task would create send, publish, file, submit, or external commit routes.
- The task would let AI, rules, reports, or retrieval write `finalDecision`.
- The task would make demo/draft source material look official.
- The task would use DEMO/DRAFT sources as production authority.
- The task requires legal interpretation rather than advisory product wording.
- Verification fails and the fix is outside the requested scope.

Stopping is correct when continuing would cross a Trust Gate boundary.
