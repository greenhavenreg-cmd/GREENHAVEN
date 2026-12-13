# RUN644 — Community governance and content lifecycle

Date: 2026-12-07  
Candidate: `0.338.256`  
Parent: RUN643 (`0.338.255`)

## Scope and implementation

RUN644 extends the existing Community Platform V2 foundation rather than creating parallel storage or bypassing existing governance.

- Added a server-only moderation inbox RPC returning bounded open/reviewing reports, recent moderation audit actions and banned-member roster.
- Added authenticated `GET /api/communities/[id]/platform?view=moderation`; authorization is checked in the database against the caller's active owner/admin/moderator role.
- Added announcement update/delete/pin/unpin operations, with server validation and moderation audit entries.
- Added event cancellation and controlled restoration before the event ends. Event creators can cancel their own events; only owner/admin can restore.
- Added resource delete and pin/unpin operations. Resource owners can delete their own resources; moderators can manage all resources.
- Wired announcement, event and resource controls into the Community hub and Communities screen. Client state changes only after a durable server response.
- All mutation requests use the authenticated session as actor, bounded input, the existing durable user mutation rate limiter and the service-role-only RPC bridge.
- New database functions revoke execute from `PUBLIC`, `anon` and `authenticated`, and grant execute only to `service_role`.
- Fixed authorization checks to coalesce NULL roles before `NOT IN` comparisons, preventing SQL three-valued-logic from accidentally treating a missing role as an allowed branch.

## Migration

`supabase/migrations/20261207130000_run644_community_governance_lifecycle.sql`

Classification: `REVIEW_REQUIRED`. It has not been applied. It adds four SECURITY DEFINER functions with pinned `search_path`; it does not widen direct client table grants.

## Verification

- RUN644 focused contract: 30/30 passed.
- RUN643 Community RSVP lifecycle: 13/13 passed.
- RUN642 social integrity: 35/35 passed.
- Migration inventory: 268 files; generated manifests synchronized.

## Not certified

No live PostgreSQL execution, SQL transactional acceptance, full Node 24.15.x typecheck/build, browser/mobile/Pi Browser acceptance, GitHub push, Supabase mutation or Vercel deployment was performed. The new migration requires disposable PostgreSQL rehearsal and target migration-history reconciliation before application.

RUN547 (`0.338.200`) remains the accepted user-designated baseline. RUN644 is a source-only review candidate, not production-approved.

## Additional authorization and UI pass

A second review identified SQL three-valued-logic risks in several pre-existing Community RPCs. RUN644 now replaces the existing announcement-create, event-create, event-RSVP, resource-upsert, report-resolve and member-remove functions with NULL-safe role/membership checks. Event RSVP rejects both missing and inactive membership (`IS DISTINCT FROM 'active'`). Resource upsert also refuses to return a row when a caller-supplied ID collides with a resource belonging to another Community.

The Community UI now includes:

- Inline announcement editing (title, content and announcement type), pin/unpin and a two-step delete confirmation.
- Event cancellation with a two-step confirmation and a moderator-only cancelled-event queue for restoration.
- Resource pin/unpin and two-step removal confirmation.
- Account-aware Community screen hydration for cancelled events, preserving the prior snapshot if the standard platform read resolves after the moderator read.
- Moderator inbox fallback hydration when the older governance report/log endpoints are unavailable; the new moderation RPC supplies bounded reports, audit actions, banned-member roster and cancelled events.

The moderator inbox caps reports/actions at 100, banned members at 100 and cancelled events at 50. The new SQL catalog/ACL acceptance script is `supabase/tests/run644_community_governance_acceptance.sql`; it has not been executed against PostgreSQL.
