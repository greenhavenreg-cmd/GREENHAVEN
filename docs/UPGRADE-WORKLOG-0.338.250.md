# Upgrade worklog — GH-CONNECT 0.338.250 / RUN638

**Date:** 2026-12-07  
**Parent:** RUN637 (`0.338.249`)  
**Status:** source-only review candidate; not user-accepted or production-approved.

## Scope

Implemented the integrated Phase C productivity collaboration tranche covering all eight requested workstreams:

1. Project team workspaces and role-scoped membership (`admin`, `editor`, `member`, `viewer`).
2. Authenticated invitations by canonical Pi username resolution or account UUID, seven-day expiry, revocation and atomic acceptance.
3. Project task assignment, active non-viewer assignee validation, assigned-task visibility and status-only assignee updates.
4. Daily/weekly/monthly recurrence with bounded intervals, manual generation, row locks and unique occurrence keys.
5. Shared read-only milestone visibility for members, owner mutation controls and milestone dashboard counts.
6. Durable reminder preferences, quiet hours, recipient-aware reminder queue, cancellation and explicit no-delivery gate.
7. Project team analytics for members, workload, completion, overdue tasks, milestones, approvals and recent activity.
8. Atomic manual approval requests/decisions with reviewer membership checks and append-only activity events.

## Coordinated release implementation steps

1. Established RUN637 as the immutable parent source baseline.
2. Reviewed existing productivity task, project, milestone, entitlement, authentication and identity contracts.
3. Added owner-scoped project membership and invitation schema with verified-account identity.
4. Added atomic invitation acceptance and project administration paths.
5. Added task assignment, active-role validation and assignee-only status updates.
6. Added recurrence rules, occurrence uniqueness, row locking and a manual generation RPC.
7. Extended milestone visibility and project delivery analytics.
8. Added recipient-aware reminder preferences, quiet hours and a durable queue without a sender.
9. Added reviewer-scoped approval requests/decisions and atomic audit events.
10. Integrated the Team workspace UI, release metadata, RLS inventory, RPC inventory and static verification.
11. Ran the full static suite, focused productivity contracts and TypeScript/TSX syntax transpilation.
12. Packaged the complete source tree and recorded remaining operational release gates.

## Changed areas

- New API routes: `collaboration`, `recurrence`, `reminders`, `approvals`, `team-analytics`.
- Extended productivity task, project and milestone APIs.
- Expanded Productivity Workspace with Team navigation, member/invitation controls, assignment, recurrence, reminder and approval panels.
- Added RUN638 SQL proposal in `docs/database-proposals/` and mirrored it under `supabase/proposals/` for source inventory/RLS checks.
- Added RUN638 static contract checks and registered them in `verify:static`.
- Updated package, lockfile and app release to `0.338.250`.
- Synchronized current README, project truth, source-of-truth, current build context and verified migration manifest.
- Corrected stale static expectations uncovered during the full verification pass (RPC proposal source inventory, voice-note retry key, mobile viewport sizing, touch target and accessible control labels).

## Safety invariants

- Productivity remains behind the existing `productivity_workspace` Premium entitlement; Free/VIP/VVIP membership logic is unchanged.
- No Pi authentication, wallet consent, A2U, payout, Mainnet, payment or OpenMind provider settings were changed.
- No unverified email identity lookup is used for invitations.
- No background recurrence scheduler, reminder sender, push/email/SMS delivery, arbitrary workflow execution, publishing or payment action is activated.
- Activity and task occurrence ledgers are append-only; acceptance and approval decisions are atomic database functions.
- RUN638 SQL is proposal-only. No Supabase migration has been applied; no GitHub push or Vercel deployment occurred.

## Verification

- RUN638 static contract suite: **56/56 passed**.
- RUN631–RUN637 regression contracts: **109/109 passed**; combined RUN631–RUN638 productivity contracts: **165/165 passed**.
- Database RLS source audit: **193 executable table names** covered; 141 tables have policy definitions and 52 are explicitly allowlisted for operator/service-role review.
- RPC source drift: **3/3 passed**, with 260 called RPCs inventoried and two genuine source gaps retained.
- Mutating API ownership: **205/205 routes** have exactly one declared domain owner.
- Release hygiene: **17/17 passed**; dependency lock consistency passed; production safety scan **21/21 passed**.
- Focused TypeScript/TSX transpile syntax checks: **15/15 passed** for changed TypeScript/TSX files.
- The full `npm run verify:static` was attempted but exceeded the available 200-second tool execution window while progressing through the legacy RUN623 checks. No failure was reported before timeout, but the complete suite is **not certified as passed**.
- source-only verification scope: static contracts and transpile syntax only; these do not prove runtime correctness or database behavior.
- Full Node.js 24.15.0 dependency-backed typecheck, ESLint, Next.js production build, PostgreSQL execution, two-account authorization/race testing and browser/device acceptance are not available/complete in this environment and remain release gates.

See `docs/RUN638-PHASE-C-TEAM-WORKSPACE-RECURRENCE-REMINDERS-APPROVALS-2026-12-07.md` for the implementation contract and migration sequence.
