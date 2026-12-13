# RUN637 — Phase C Project Milestones

Release: `0.338.249`  
Baseline: RUN636 `0.338.248`  
Date: 2026-12-07

## Delivered

- Added first-class project milestone/deliverable records with title, definition-of-done description, optional due date and lifecycle (`planned`, `in_progress`, `at_risk`, `done`).
- Added authenticated GET/POST/PATCH/DELETE API with Productivity Pro entitlement checks, durable fail-closed rate limits, bounded request bodies, strict UUID validation, owner-scoped reads and mutations, and private no-store responses.
- Project ownership is checked before milestone reads and creation. A composite `(owner_id, project_id)` foreign key in the SQL proposal independently prevents cross-owner project references.
- Added project-card milestone entry points and a milestone panel supporting creation, status updates and confirmed deletion.
- Database proposal enables RLS, revokes direct anon/authenticated grants and grants table access only to `service_role`.
- Milestone completion timestamps are constrained to agree with the `done` state.

## Database activation

`docs/database-proposals/RUN637_PRODUCTIVITY_PROJECT_MILESTONES.sql` is a proposal only. It depends on RUN633's `gh_productivity_projects` table and its owner-scoped composite key. Review migration ordering, the actual Testnet schema and existing grants before application. This release does not apply SQL or change any Supabase environment.

## Explicitly not activated

No team invitations, cross-user assignments, recurring background generation, email/push reminders, external automation, payment execution or wallet permissions were enabled. These need separate identity, scheduler, delivery and operational validation.

## Verification

- RUN637 focused checks: 19/19
- RUN636 dependencies: 18/18
- RUN635 private task updates: 13/13
- RUN634 project relationships/workflow history: 17/17
- RUN633 portfolio/analytics: 13/13
- RUN632 productivity automation: 16/16
- RUN631 task foundation: 13/13

The focused checks validate source contracts and migration contents; they do not substitute for live PostgreSQL execution, concurrency tests, full project typecheck, ESLint or a production Next.js build.
