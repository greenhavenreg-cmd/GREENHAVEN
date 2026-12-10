# RUN633 — Phase C Productivity Portfolio & Intelligence

Version: `0.338.245`

## Delivered

- First-class named productivity projects with bounded description, approved color palette, lifecycle state, optional start/target dates, owner scoping and CRUD endpoints.
- Project portfolio UI with task-label progress matching, target date visibility, lifecycle pause/activate and explicit project deletion confirmation. Deleting a project does not delete task rows.
- Owner-scoped productivity analytics across up to 1,000 most recently updated tasks, 200 projects and 100 saved workflows.
- Analytics include completion, open, overdue and blocked totals; 30-day task activity; priority distribution; task-label project comparison; project lifecycle and overdue target counts; and manual workflow inventory.
- CSV export of up to 1,000 tasks with formula-injection mitigation, private/no-store response headers and durable fail-closed rate limiting.
- Dedicated RUN633 static contract checks integrated into `verify:static`.

## Security model

- Every project, analytics and export request resolves the authenticated principal on the server.
- Premium service entitlement `productivity_workspace` is checked server-side; membership tiers are not modified.
- Project reads/writes use owner filters. Analytics and exports use the authenticated owner ID only.
- Durable rate limits fail closed when the control plane is unavailable.
- Project SQL enables RLS, revokes browser-role table privileges and grants service-role access only.
- CSV values are quoted and spreadsheet formula-leading values are prefixed to prevent formula execution.

## Database gate

`docs/database-proposals/RUN633_PRODUCTIVITY_PROJECT_PORTFOLIO.sql` is a proposal only. It creates the project table and indexes task-label grouping. It does not mutate Premium subscription rows or membership records. The project API will remain unavailable until this proposal is reviewed and applied to the intended Testnet database.

## Known boundaries

- Project/task linkage is by normalized project name in `project_label`; there is no project_id FK yet. The UI communicates this requirement.
- Analytics are bounded snapshots, not a full event-sourced audit history or financial attribution system.
- CSV export is capped at 1,000 most recently updated tasks.
- Workflow definitions remain manual checklists. No automatic trigger, reminder delivery, arbitrary code, payment, message, publishing or external side effect is executed.
- No team member assignment or cross-user shared workspace is claimed by this increment.

## Verification

- RUN633 static contract checks: 13/13.
- Full project typecheck, ESLint and Next.js production build are not claimed. Runtime Node is 22.16.0; project engine requires Node 24.15.0 or later, and dependencies are not installed in this environment.
- No SQL was applied. No GitHub push, Vercel deployment or Pi payment execution occurred.
