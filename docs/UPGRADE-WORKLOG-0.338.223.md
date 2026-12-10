# Upgrade worklog — 0.338.223 RUN570

## Implementation sequence

1. Re-opened the exact RUN569 candidate archive and inspected the Pi earnings execute route, RUN516 execution-reset RPC, RUN520 payout recovery SQL, cancellation route, maintenance cron, and existing RUN520 regression checker.
2. Confirmed the critical ordering: the worker calls Pi `createPayment` before it persists the returned provider payment ID using `gh_pi_earnings_payout_bind_provider_payment`. A failed/lost bind response can therefore leave a real Pi payment unrecorded in the request row.
3. Removed the unsafe assumption that `provider_payment_id IS NULL` proves no Pi payment exists. The stale SQL now auto-releases only never-started, attempt-0, reserved requests with no provider evidence, no execution start/lease and no active shared A2U lane.
4. Added a separate `needsOperatorReview` result for stale attempted requests with no bound provider ID. These requests are never auto-refunded based on database absence alone.
5. Updated the maintenance cron to enqueue those ambiguous requests for operator/provider reconciliation while preserving authoritative Pi checks for requests with provider IDs.
6. Added one same-ID idempotent retry around the provider-ID bind to recover from a lost REST response after a successful database commit.
7. Strengthened the focused RUN520 checker to assert the new financial safety invariants, ACL boundary, cron review path, and same-ID bind retry.
8. Updated the release report, worklog, README, CURRENT_BUILD_CONTEXT, PROJECT_TRUTH and SOURCE_OF_TRUTH to distinguish the RUN570 candidate from the accepted RUN547 baseline.
9. Synchronized package/lockfile/app release metadata, migration inventory and verified manifest to `0.338.223`; RUN547 remains the accepted user-designated baseline.
10. Preserved the source-only verification boundary and explicit no-go status; no remote mutation or deployment was attempted.

## Verification evidence

- Focused RUN520/RUN570 payout-safety checker: 15/15 passed.
- Focused RUN520/RUN570 payout-safety checker: 15/15; RUN568 Web Crypto boundary: 7/7; RUN569 Deno/Next.js boundary: 6/6.
- Documentation hygiene, dependency-lock integrity, project truth 11/11, migration inventory and Phase 24 final release review passed. Prebuild dry-run discovered 540 checks (dry-run only).
- Full `npm run verify:static` was attempted but did not complete within the execution window. An initial run exposed a README release-boundary assertion; that assertion was corrected, and the final Phase 24 release review passed on a later run. A complete static-suite pass is not claimed.
- Node strip-types syntax checks passed for the modified execute and maintenance TypeScript routes.
- Source-only verification scope: the payout SQL, execute route and maintenance cron are covered by source-contract checks; this does not prove a live Pi provider recovery or hosted database behavior. Workspace Node version is 22.16.0 while the project requires Node 24.15.0 (`^24.15.0`); full supported-runtime Next.js build/typecheck/lint and live Testnet payout acceptance remain outstanding.

## Runtime and release boundary

This is a source-only candidate. The corrected RUN520 migration has not been applied to Supabase in this run. No payout rows or balances, provider payments, secrets, scheduler, GitHub, or Vercel state were changed. RUN547 remains accepted; RUN570 is review-only; production remains **NOT APPROVED**.
