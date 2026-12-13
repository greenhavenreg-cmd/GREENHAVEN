# RUN543 — Community Production Readiness

**Package:** `gh-connect@0.338.196`  
**Parent candidate:** RUN542 (`0.338.195`)  
**Date:** 1 December 2026  
**Status:** Source candidate only; not deployed. The user-designated source of truth remains RUN529 unless explicitly promoted.

## Implemented

1. Community join now treats the authenticated server response as the sole authority. `active` is the only result that adds a member locally; `pending` remains a request and is not inserted into the active member list.
2. Community creation no longer creates or enrolls the owner in Chat. The join path no longer calls the messaging membership-repair endpoint. Generic message persistence now rejects non-members instead of auto-provisioning a conversation or adding a sender. Community membership and realtime Chat membership remain separate; Chat access is granted only through the dedicated create/join/review workflow.
3. Community directory classification now requires an explicit Community domain marker (`kind === "community"` or `communityId`); a group display name alone no longer promotes a normal group chat into Communities.
4. Added an authenticated outgoing join-request read API and a cancellation API. Both use server-side session identity; clients cannot supply another user's ID.
5. Added service-role-only Postgres RPCs to list a user's pending requests and atomically cancel only their own still-pending request. A race with approval is handled by the conditional update; if approval already won, cancellation returns a conflict rather than overwriting membership.
6. Added a Discover-area “Your pending requests” inbox with loading, unavailable, empty, cancellation-busy and success/failure states.
7. Added a manager-only event creation form with title, description, start/end times, location and category. The UI rejects past/invalid ranges; the API also rejects past starts.
8. Removed the pre-server local event creation side effect. Event creation now depends on the durable platform API response.
9. Added a manager-only resource publishing form for links, guides, documents, templates and media, with bounded title/description/content and URL validation enforced again by the API.
10. Event RSVP now starts from the server's `rsvpStatus`, uses a busy state, and persists cancellation as `declined`; the UI changes only after the durable request succeeds.
11. Preserved the existing manager role verification, platform RPC authorization, API body bounds, mutation rate limits, and service-role-only database access.
12. Leave, approve and decline operations are now server-first; local membership and pending-queue mirrors change only after durable confirmation.
13. Reports and announcements no longer invoke a local domain write before their canonical durable API write, avoiding duplicate or ghost local actions.
14. The outgoing-request inbox read is protected by durable fail-closed rate limiting; cancellation also uses the existing mutation rate limiter.
15. Event forms include an optional HTTPS virtual meeting link; inline resource guide content is now rendered in an accessible expandable reader rather than being accepted and hidden.
16. Updated release identity, package lock, release metadata, migration inventory, documentation and focused regression gates.

## Database change

New source migration: `supabase/migrations/20261201170300_run543_community_outgoing_join_requests.sql`.

It adds:
- `gh_community_join_requests_list(text, integer)`
- `gh_community_join_request_cancel(text, text)`

Both functions use `SECURITY DEFINER` with fixed `search_path`, revoke execution from `PUBLIC`, `anon` and `authenticated`, and grant execution only to `service_role`. The API authenticates the caller and supplies the session-resolved user ID. The migration has **not** been applied to Supabase. Until it is applied and verified on Testnet, the outgoing-request inbox correctly reports that its data is unavailable and does not fabricate an empty list.

## Verification boundaries

- Focused RUN543 static source contract: 26/26 passed.
- RUN542 Community experience: 14/14; RUN537 scroll stability: 9/9; RUN427 directory: 11/11; RUN429 durable invitations: 17/17.
- RUN479 role truth: 10/10; RUN493 mute truth: 6/6; Community global standard: 11/11; independent marketplace/community audit: 42/42.
- Phase 4 Community completion: 21/21; Phase D Community completion: 11/11; Phase D privacy policy: 10/10; poll accessibility: 10/10; Community idempotency: 5/5; RUN483 failure truth: 14/14.
- Documentation hygiene passed; release hygiene 17/17; migration inventory synchronized at 253 files; RPC source-drift 3/3; dependency-lock coverage passed.
- TypeScript/TSX syntax transpilation passed for all ten modified TS/TSX files.
- Full `npm run verify:static`: not yet completed.
- Dependency-backed TypeScript check / Next.js build: not run; extracted workspace has no `node_modules` and uses Node 22.16.0, while project requires Node 24.15.0.
- SQL migration execution, Testnet RPC verification, RLS/advisor checks: not run.
- Android/Pi Browser and multi-account end-to-end tests: not run.
- No Git push, Vercel deployment, Vercel environment mutation or remote Supabase mutation was performed.

## Known remaining production gates

- Apply and verify the RUN543 migration on Testnet before enabling the outgoing-request API in a deployed build.
- Verify the Community join / Chat request flows on two real accounts, including private/request communities and approval races.
- Verify manager-only event/resource publishing and RSVP cancellation against Testnet.
- Complete the full supported-Node static suite, build and Android/Pi Browser acceptance.
