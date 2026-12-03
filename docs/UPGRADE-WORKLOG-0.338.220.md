# Upgrade worklog — 0.338.220 RUN567

**Date:** 2026-12-03  
**Parent:** RUN566 (`0.338.219`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Candidate status:** review only; production NOT APPROVED

## Scope

Resolve additional worker reliability weaknesses and perform a read-only live activation audit of the connected Supabase project against the outstanding notification deployment checklist.

## Implementation

1. Reopened the exact RUN566 archive and verified its notification worker, scheduler proposal, migration source and operator harness.
2. Inspected the push worker's request parsing, authentication and batch-claim path.
3. Added a finite failure-classification policy for provider HTTP and network errors.
4. Classified deterministic subscription/envelope faults as permanent failures.
5. Reduced the per-invocation outbox claim cap to 20.
6. Required an explicit, length-bounded Bearer credential before constant-time comparison.
7. Added 32 runtime invariants for expired, transient and permanent outcomes.
8. Reconciled the connected project's migration list, public table inventory, Edge Function list and extension state using read-only calls.
9. Recorded the exact target-identification and activation blockers without inferring Testnet/Mainnet.
10. Preserved the unapplied migration/proposal, disabled sender gate, RUN547 accepted baseline and production no-go boundary.

- Added `delivery-policy.ts` to distinguish expired endpoints, transient provider/network failures and permanent local/data faults.
- Prevented deterministic local subscription/envelope faults from consuming repeated retry attempts.
- Reduced worker maximum claim size to 20, matching the proposed one-minute scheduler batch.
- Required a bounded explicit Bearer credential before constant-time worker-secret comparison.
- Added runtime and source-contract tests for the worker policy and activation blockers.
- Added a live activation-readiness report with exact connected-project observations and no inferred Testnet/Mainnet label.

## Live read-only audit

- Connected Supabase project: `jhlsjnmfpakvibuuoygx`, active/healthy, PostgreSQL 17.12.0.000, region eu-west-1.
- 247 migration records; latest `20261126161651`.
- RUN566 social pagination migration `20261202190000` absent.
- No remote-push tables present in the returned public table inventory.
- No deployed Edge Functions returned.
- `pg_cron` and `pg_net` not installed; Vault installed.
- No warning-or-higher advisor issues returned.
- Project metadata does not identify Testnet or Mainnet.

## Verification

This increment is source-only verification scope; no remote activation or production deployment is claimed.

- `node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/test-run567-push-delivery-policy.mjs`: 32/32.
- `node scripts/check-run566-notification-delivery-history.mjs`: 114/114.
- `node scripts/check-run567-notification-activation-readiness.mjs`: 15/15.
- RUN566 push envelope/VAPID and history cursor tests remain regression gates.
- Full static suite and final release checks are to be executed before packaging.
- Node 22.16.0 only; project requires Node 24.15.0. No node_modules installed.
- Deno and Supabase CLI unavailable; outbound Deno binary download could not resolve host. No Deno lockfile generated.
- No live two-device acceptance, Edge Function deployment, secrets configuration, migration application, extension enablement, Cron activation, Git push or Vercel deployment.

## Release boundary

RUN567 is a source review candidate only. RUN547 remains the accepted baseline. Production NOT APPROVED.
