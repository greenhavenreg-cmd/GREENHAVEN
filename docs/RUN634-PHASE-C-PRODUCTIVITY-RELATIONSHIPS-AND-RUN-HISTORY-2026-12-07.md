# RUN634 — Phase C productivity relationships and workflow run history

Release: `0.338.246`  
Baseline: RUN633 (`0.338.245`)  
Status: source implementation complete; database proposal only; deployment and database activation not performed.

## Delivered

- Replaced new task assignment's free-text project matching with a project selector backed by the real project UUID.
- Task create/update endpoints validate that the selected project belongs to the authenticated owner before writing it.
- Kept `project_label` as a compatibility/display field so legacy tasks and analytics continue to work.
- Added a safe backfill that links only unambiguous exact owner/name matches; ambiguous duplicate project names remain untouched.
- Added `ON DELETE SET NULL` for project references, preserving task rows and their legacy labels when a project is deleted.
- Added owner-scoped manual workflow run history, with Premium entitlement checks, durable fail-closed rate limits, bounded requests, workflow ownership checks, and idempotency keys.
- Added UI controls to explicitly record a manually completed checklist and view recent run history.
- Run history is an audit record only. No scheduler, automatic trigger, message, payment, publishing, or arbitrary code execution is enabled.

## Database proposal

`docs/database-proposals/RUN634_PRODUCTIVITY_RELATIONSHIPS_AND_RUN_HISTORY.sql`

Apply only after the RUN631, RUN632 and RUN633 productivity proposals are reviewed and installed in order on the intended Testnet database. This proposal expects `gh_productivity_tasks`, `gh_productivity_projects`, and `gh_productivity_workflows` to exist.

## Verification

Run `npm run check:run634`, `npm run check:run633`, and `npm run check:run632` under the project's required Node 24.15+ runtime. The RUN634 static check covers ownership, compatibility, non-destructive deletion, safe backfill, run idempotency, RLS/grants, UI history and external-action boundaries.

Full typecheck, ESLint, production build, PostgreSQL execution, and live Testnet verification must be performed in a Node 24.15+ environment after the proposal is applied. No database changes, GitHub push, Vercel deployment, or payment actions were performed in this run.
