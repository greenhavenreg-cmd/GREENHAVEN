# RUN638 — Phase C Team Productivity Platform

**Release:** `0.338.250`  
**Baseline:** RUN637 `0.338.249`  
**Date:** 2026-12-07  
**Database status:** SQL proposal only — not applied to Testnet or Mainnet.

## Integrated delivery (items 1–8)

1. **Team workspaces:** project-scoped membership, active/suspended status, roles (`admin`, `editor`, `member`, `viewer`), member lists, shared project visibility and activity feed. The project owner remains the ultimate authority; an active project admin can manage invitations and membership roles.
2. **Invitations:** invitations target a verified `auth.users.id` UUID rather than an unverified email address. Invites expire after seven days, are visible in a global invitation inbox even before the recipient has a project selected, are one-time accepted, can be revoked by an owner/admin, and use a unique pending-invite constraint plus atomic membership upsert to make retries safe.
3. **Assignment/accountability:** tasks carry an optional `assigned_to` account. Only active non-viewer project members can be assigned. Assignees see only their assigned shared tasks. Members can update status; Editors/Admins can also edit assigned-task title, description, priority and due date. Project owners retain task assignment and deletion authority; Viewers cannot be assigned. Assignment and completion events are recorded.
4. **Recurring tasks:** daily, weekly (selected weekdays), and monthly recurrence with bounded intervals, start/end dates and source-task linkage. Occurrence generation is an explicit manual action. A row lock, unique `(rule_id, occurrence_on)` key and atomic database function prevent concurrent duplicate generation. Generation is capped at 30 per request; no cron/scheduler is enabled.
5. **Milestone/deliverable dashboard:** retains RUN637 milestone CRUD for owners, enables active project members to read milestones, logs milestone changes, and includes milestone totals/completion/at-risk figures in team analytics.
6. **Reminder preferences/queue:** durable per-account preferences include enablement, in-app toggle, timezone and quiet hours. The queue supports task due, milestone due and pending-approval reminders, deduplication and cancellation. It separates the project owner from the authenticated recipient so reviewers can queue their own pending-approval reminder without crossing project ownership. It is a stored queue only; there is no sender/worker, push, email or SMS delivery.
7. **Team analytics:** project-scoped team counts, role distribution, task totals, completion, blocked/overdue workload, assignee completion rates, milestone health, approval totals and recent activity. It is operational reporting, not employee scoring or financial attribution.
8. **Approval workflows:** project-bound task/milestone/workflow review requests, active-member reviewer validation, reviewer-only one-way approve/reject decisions, bounded decision notes, timestamps and activity audit events. Approval requests and reviewer decisions use locked database functions that commit approval state and audit events atomically. Approval is an audit decision only; it does not publish, execute workflows, transfer funds or trigger external actions.

## Security and data boundaries

- Every new API route authenticates the caller, applies a durable fail-closed rate limit, requires the existing `productivity_workspace` Premium entitlement, and returns private/no-store responses.
- No email matching or email-based account discovery is used. Invitation recipients must be known account UUIDs and accept while authenticated as that account.
- All new tables have RLS enabled; direct `anon` and `authenticated` table privileges are revoked. Server-side service-role REST is the sole application data path.
- Composite `(owner_id, project_id)` foreign keys prevent cross-owner project references. Task assignment checks active membership and excludes viewer role.
- Members see shared project metadata, team activity/analytics and milestones. Task lists include only their assigned tasks; assigned members can only change task status. Owner-only mutation paths remain owner-scoped.
- Admin can manage invitations/roles/membership and edit details on tasks assigned to them. Editors can edit details on tasks assigned to them. Members can update status on assigned tasks. None gain project-owner deletion/assignment authority. Viewer is read-only and cannot be assigned tasks.
- No Pi authentication, wallet consent, Mainnet, A2U, payout, payment, membership billing or OpenMind provider behavior was changed.

## Required database sequence

Review and test the proposal set in dependency order: RUN631 tasks/entitlement → RUN632 workflows → RUN633 project portfolio → RUN634 task/project relationships → RUN635 task notes → RUN636 dependencies → RUN637 milestones → RUN638 team platform. These are separate proposals; RUN638 does not silently install or rewrite the earlier proposals. Confirm the target Testnet baseline and compare all constraints, existing table definitions, grants and entitlement data before producing canonical migrations.

## Explicitly not activated

- No background recurrence scheduler or reminder delivery worker.
- No push, email, SMS, external integrations or notification sender.
- No automatic workflow execution, content publication, payment or wallet action.
- No SQL was executed against Supabase; no migration history was changed.
- No GitHub push, Vercel deployment or live Testnet acceptance was performed.

## Verification status

RUN638 static contract suite passed 56/56; RUN631–RUN637 regression contracts passed 109/109 (165/165 combined). RLS source audit passed for 193 executable table names, RPC source drift passed 3/3, route ownership passed for all 205 mutating routes, release hygiene passed 17/17, dependency lock consistency passed, and the production safety scan passed 21/21. The complete `npm run verify:static` was attempted but timed out after 200 seconds while progressing through the legacy RUN623 checks; it is not certified as a complete pass. Changed TypeScript/TSX files passed syntax transpilation. Static checks do not substitute for a full Node.js 24.15 production typecheck/build, PostgreSQL migration execution, multi-account RLS/authorization tests, race/concurrency tests, or real Testnet browser acceptance. Those remain mandatory release gates before production use.
