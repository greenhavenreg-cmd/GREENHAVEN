# RUN635 — Phase C task discussion and private updates

Release: `0.338.247`  
Baseline: RUN634 `0.338.246`

## Delivered
- Added owner-scoped task notes through `GET` and `POST /api/productivity/task-notes`.
- Reuses the existing authenticated-user resolution, Productivity Pro entitlement, durable fail-closed rate limiting, bounded JSON parsing, and private/no-store response policy.
- Verifies task ownership before every read or write; notes cannot be attached to another user's task by guessing an ID.
- Notes are append-only in this release; no edit/delete endpoints are exposed.
- Added a task-card Updates panel for progress context and private notes.
- Added `docs/database-proposals/RUN635_PRODUCTIVITY_TASK_NOTES.sql`. This is a proposal, not an applied migration. It enables RLS and revokes direct anon/authenticated table access; server access is through service-role API after owner checks.

## Activation requirements
Apply RUN631 task foundation, RUN633 projects, RUN634 relationship/run-history, then RUN635 task-notes SQL in dependency order after review. Do not apply these automatically. No reminder delivery, team sharing, scheduler, external automation, payments, or publishing was activated.

## Verification
Run `npm run check:run635` and the existing RUN634–RUN631 checks. Full production build/typecheck/lint require the repository's pinned Node 24.15+ environment and installed dependencies.
