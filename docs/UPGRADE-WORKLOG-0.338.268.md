# RUN656 — Discovery, Connect & Match integrity expansion

**Candidate:** `gh-connect@0.338.268`  
**Base:** RUN655 (`0.338.267`)  
**Status:** source-only review candidate; not production-certified.

## Scope implemented

### 1. Discovery ranking and privacy
- Pending connection requests and mutual matches are suppressed from recommendation suggestions.
- Ranking helper accepts explicit pending-request, passed and excluded identity sets; duplicate identities remain collapsed and ordering remains deterministic.
- Location ranking and Nearby discovery now fail closed unless the persisted owner-controlled `settings.locationDiscoveryEnabled` flag is explicitly true. A separate Settings toggle defaults off; a request-level ranking flag cannot grant location permission. The same consent gate is propagated into multi-object people/community/event ranking.
- Age-band similarity is opt-in; missing age is never replaced by a synthetic age.
- New-member discovery parses both epoch and ISO timestamps and no longer substitutes currently-online people when no new-member timestamps exist.
- The legacy Find-domain `communities()` placeholder no longer re-labels person profiles as community entities; it returns an empty list until a typed community provider is wired. The dedicated community directory remains the actual source.
- The Discovery screen and Universal Search now load active service listings from `/api/marketplace/listings?scope=public&kind=service` and require a durable response; they do not present localStorage-only or sample services as canonical Marketplace results. Both paths abort stale requests and report service-source unavailability instead of silently substituting sample data.
- Blocked/muted people, event organizers, community-board authors and service sellers are suppressed across the multi-object discovery adapter. Universal Search passes its block/mute state into the same adapter. Nearby uses the saved `locationRadius` setting, clamped to a bounded range, and returns a bounded requested result count.

### 2. Connect relationship integrity
- Connection request creation, acceptance, decline and block now share the canonical pair advisory lock used by match-signal/block workflows.
- Block wins a race against request/accept; it cancels pending requests and removes the pair's connection context, follow edges and match signals. Unblock never resurrects them.
- Request creation rejects blocked pairs, accepted connection pairs and reverse pending requests. Intent JSON is validated in SQL against the canonical allowlist.
- Accept and decline retries are idempotent. Accept returns the existing accepted row; decline returns the existing declined row.
- Connection create and accept events are emitted to the transactional outbox from the same request-row transaction. A dedicated notification RPC rechecks request status, active connection context and block state while holding the same pair advisory lock, then inserts the notification in that transaction. Block operations cancel queued connection events; in-flight workers revalidate request/block state under the same pair lock before inserting a notification. A narrow service-role-only `gh_outbox_status` RPC reports event state without granting direct `gh_domain_outbox` table reads. The API reports actual outbox processing state rather than claiming a best-effort notification was delivered.
- Request, accept and decline API routes now sanitize target IDs. The pending request list is rate-limited and fails closed if block state cannot be loaded; blocked peers are filtered from the response.

### 3. Match integrity
- Match remains separate from friendship/connection. The match-signal route now reports `notificationQueued` only for like/superlike, not for pass. Durable pass IDs from the matching inbox hydrate into the discovery session, suppress passed profiles from recommendation cards, and are cleared when a new like/superlike replaces a pass. Offline pass now reports that connectivity is required rather than claiming an unimplemented offline queue.
- The existing RUN598 matching event worker remains the single shared registry and now also handles the two connection lifecycle events.

## New migration

`supabase/migrations/20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql`  
**REVIEW_REQUIRED — not applied.** It depends on the canonical connection schema plus RUN598 and RUN655 outbox primitives.

The Supabase migration CLI was not available in the source container, so the migration file was created using the repository's existing timestamp/name convention. No connected Supabase database was mutated.

## Tests added

- `scripts/check-run656-discovery-relationship-integrity.mjs` — 35 static producer, consumer, route, privacy and source-wiring assertions.
- `scripts/test-run656-discovery-relationship-integrity.mjs` — runtime tests for pending/matched/blocked suppression, opt-in age ranking, location permission, community placeholder safety and ISO new-member dates.
- `supabase/tests/run656_relationship_integrity_acceptance.sql` — disposable transaction acceptance for request/accept/decline idempotency, outbox events, block cleanup and unblock non-resurrection.
- `scripts/test-run656-relationship-concurrency.sh` plus pgbench SQL — concurrent block-vs-accept race harness. Requires explicit disposable DB confirmation.

## Validation performed

- RUN656 static checks: 35/35 passed.
- RUN656 discovery/relationship runtime tests: passed, including passed-user suppression, explicit location consent/radius, server-backed service results and blocked-seller filtering.
- Existing focused regression checks passed: RUN547 52/52; RUN548 8/8; RUN589 22/22; RUN575 24/24; RUN284 Match inbox privacy 10/10; RUN648 39/39; RUN649 38/38; RUN651 20/20; RUN653 16/16; RUN654 30/30; RUN655 48/48.
- Phase 5 discovery ranking runtime tests passed. TypeScript `transpileModule` syntax diagnostics passed for 21 changed TS/TSX files. Phase 23 migration integrity passed across 274 canonical migrations and 564 SECURITY DEFINER definitions; clean migration inventory passed (274 unique 14-digit files); Run300 release integrity passed 22/22; migration manifest and project-truth checks passed.

## Important limits / outstanding validation

- No PostgreSQL, `psql`, `pgbench`, or Supabase CLI is installed in the source container; SQL acceptance and concurrent race tests were not executed.
- The connected Supabase Testnet migration history currently contains 256 entries through `20261203024545`; RUN594, RUN598, RUN655 and RUN656 are not recorded there. The database's live connection RPC definitions also predate the pair-lock hardening. This release does not apply any migration.
- Dependencies are absent and the source container uses Node 22.16.0; the project requires Node 24.15.x. Full TypeScript, lint and Next production build are not certified.
- No GitHub push or Vercel deployment occurred.

## Source inventory

The synchronized repository inventory contains 274 canonical migration files: 125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL and 146 REVIEW_REQUIRED. RUN656 is explicitly REVIEW_REQUIRED. The inventory is a source-file classification only and does not establish remote application.

## Release boundary

RUN547 (`0.338.200`) remains the accepted baseline. RUN656 is a source-only candidate. Do not apply RUN656 until migrations through RUN655 are installed on a disposable PostgreSQL database and both the transaction acceptance and concurrent block/accept race tests pass.
