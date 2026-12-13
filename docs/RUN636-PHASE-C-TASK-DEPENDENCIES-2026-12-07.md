# RUN636 — Phase C Task Dependencies

Release: `0.338.248`  
Date: 2026-12-07  
Base: RUN635 (`0.338.247`)

## Delivered

- Added authenticated, Productivity Pro-gated dependency API: list, create and remove task prerequisites.
- Both task endpoints are verified against the authenticated owner before a relationship can be created.
- Self-dependencies and transitive cycles are rejected; graph traversal is bounded to 5,000 nodes.
- Duplicate dependency requests are idempotent through the database unique constraint and PostgREST conflict-ignore behavior.
- Added task-board dependency controls within the existing task Updates panel.
- Added `RUN636_PRODUCTIVITY_TASK_DEPENDENCIES.sql` as a review-only proposal.
- The SQL proposal adds RLS, service-role-only grants, composite owner/task foreign keys, deletion cleanup, and a transaction-scoped per-owner advisory lock plus trigger to reject cycles even under concurrent inserts.

## Safety boundaries

Dependencies are planning metadata only. They do not automatically change task status, block completion, trigger workflows, send reminders, or invoke external services. Team membership, shared workspaces, user invitations and assignment have not been enabled in this release. The migration proposal has not been applied.

## Verification performed

- RUN636 dependency checks: 18/18.
- RUN635 task notes: 13/13.
- RUN634 relationships/workflow runs: 17/17.
- RUN633 portfolio/analytics: 13/13.
- RUN632 automation/calendar: 16/16.
- RUN631 task foundation: 13/13.
- RUN630 cloud drafts/report history: 18/18.
- RUN629 brand workspace: 9/9.
- RUN629 research collaboration/reporting: 18/18.
- RUN629 creator scheduling: 24/24.
- Focused Phase C and adjacent regression checks: 159/159.
- TypeScript syntax transpilation for changed route and UI component: 2/2.
- Release hygiene: 17/17.
- Dependency lock consistency: passed.
- Secret-pattern scan: 3,385 text files; zero potential secret findings.
- Canonical migration inventory: 265 files.

## Not verified / activation requirements

- Full repository `verify:static` was not run end-to-end; previous baseline reports include an unrelated RLS coverage failure around `gh_openmind_ai_usage_ledger`.
- Full `tsc --noEmit`, ESLint and Next.js production build were not run. The current runtime is Node 22.16.0 while the project requires Node 24.15.0, and dependencies are not installed in this workspace.
- No PostgreSQL execution or concurrency integration test was possible; SQL trigger and advisory-lock behavior still requires execution against a disposable test database before release activation.
- RUN631–RUN636 database proposals remain unapplied. No Supabase mutation, GitHub push, Vercel deployment, Pi authentication change, wallet consent change or payout execution occurred.
