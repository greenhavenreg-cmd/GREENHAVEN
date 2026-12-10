# RUN656 validation report — Discovery / Connect / Match

**Candidate:** `gh-connect@0.338.268`  
**Parent:** RUN655 (`0.338.267`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** source-only review candidate; not production-certified.

## Implemented scope

- Connection request, accept, decline and block RPCs use the same canonical pair advisory lock.
- Block cancels pending requests, removes the pair's connection context/follow/match edges, cancels queued connection outbox events and never restores relationships on unblock.
- Connection create/accept triggers enqueue outbox events in the same database transaction as the request mutation.
- Connection notifications use a service-role-only RPC that rechecks request status, block state and accepted context while holding the same pair lock before inserting the notification. The API reads event state through a narrow status RPC; direct outbox table reads remain revoked.
- Connection request routes sanitize target IDs, rate-limit writes/reads, fail closed when block state is unavailable and filter blocked peers.
- Durable match pass IDs hydrate from the matching inbox and suppress passed profiles across recommendation surfaces. A like/superlike clears a previous pass. Offline pass no longer claims an unimplemented sync queue.
- Nearby/location ranking is off by default and has a separate settings opt-in. The persisted radius is bounded and used by Nearby. Request-level signals cannot grant location permission.
- Discovery and Universal Search use active Marketplace service listings from the durable API, not localStorage/sample data. Blocked/muted people, event organizers, activity authors and service sellers are suppressed.
- Age similarity is opt-in; no default age is fabricated. Community discovery no longer maps person profiles to fake community cards. New-member discovery parses epoch and ISO timestamps.

## Validation performed

- RUN656 static checks: **35/35 passed**.
- RUN656 discovery/relationship runtime test script: **PASS**.
- Focused regressions: RUN547 52/52; RUN548 8/8; RUN589 22/22; RUN575 24/24; RUN284 10/10; RUN648 39/39; RUN649 38/38; RUN651 20/20; RUN653 16/16; RUN654 30/30; RUN655 48/48.
- Phase 5 discovery ranking runtime tests: PASS.
- TypeScript `transpileModule`: 21 modified TS/TSX files passed syntax diagnostics.
- Phase 23 migration integrity: 274 canonical migrations and 564 SECURITY DEFINER definitions passed fixed-search-path checks.
- Clean migration inventory: 274 unique 14-digit SQL migrations.
- Run300 release integrity: 22/22 passed.
- Migration source manifest and project-truth checks: passed.
- The original RUN656 static-suite attempt was stopped at the execution-window limit. During the RUN657 follow-up, the legacy checker mismatches were repaired and the complete current repository `npm run verify:static` passed: 8,883 PASS lines, zero FAIL lines.

## Full audit update — 2026-12-08

- The connected Supabase Testnet project is ACTIVE_HEALTHY on PostgreSQL 17.12.0.
- Remote migration history contains 256 entries and ends at `20261203024545`. The local source inventory contains 274 canonical migrations. Version identifiers diverge in the late-November history: the remote history contains migration versions not present in this source tree, while the source contains later migrations absent from the remote history. This is migration-history drift, not a simple count-only backlog; do not bulk-apply the 18-count difference or run `db push`. Reconcile exact version/name pairs and schema state first.
- The live public schema contains 173 tables versus the source contract's 184-table expectation. All 173 live public tables have RLS enabled.
- Supabase's 37 RLS-enabled/no-policy informational findings were inspected: all 37 have no direct SELECT/INSERT/UPDATE/DELETE grants to `anon` or `authenticated`, consistent with a server-only access boundary. Do not add permissive client policies to silence the linter.
- Read-only catalog inspection found zero public tables without RLS and zero SECURITY DEFINER functions without a fixed `search_path`. Supabase reported no warning- or critical-severity issues in the current advisor run. Informational unused-index findings require workload evidence before removal.
- Vercel project discovery and GitHub repository discovery through the connected integrations returned no matching project/repository, so no remote source or deployment was modified.
- The full static suite ran to completion in this audit and exposed one documentation gate failure: README lacked the exact `production status: NOT APPROVED` marker. The README was corrected; the suite must be rerun before this change can be called verified.

## Outstanding gates

- PostgreSQL acceptance SQL and pgbench block/accept race harness are included but **not executed**; PostgreSQL, `psql` and `pgbench` are unavailable in the source container.
- The connected Supabase Testnet was inspected read-only: migration history contains 256 entries through `20261203024545`; RUN594, RUN598, RUN655 and RUN656 are not recorded. `gh_domain_outbox` and `gh_outbox_enqueue` are absent there, so RUN598/RUN655 prerequisites must be reconciled and installed on a disposable PostgreSQL database before RUN656 can be exercised. No migration was applied.
- Full `tsc` could not be certified because project dependencies/framework type packages are not installed. The environment is Node 22.16.x while the project requires Node 24.15.x. Lint and Next.js production build were not run.
- Android, desktop, Pi Browser and multi-account browser E2E were not run.
- No GitHub push or Vercel deployment occurred.

## Migration and release boundary

`supabase/migrations/20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` is **REVIEW_REQUIRED and unapplied**. It depends on the connection schema plus RUN598/RUN655 outbox and notification prerequisites. Validate transaction rollback, duplicate request retries, accept/block races, stale notification suppression, notification dedupe, outbox cancellation, ACL/RLS and multi-worker recovery on disposable PostgreSQL 17 before any target application.

The generated inventory contains 274 canonical migration files (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 146 REVIEW_REQUIRED). This is a source inventory, not evidence of remote application. RUN547 remains the accepted baseline; RUN656 is not production-certified.
