# RUN657 validation report — Testnet payout execution safety

**Candidate:** `gh-connect@0.338.269`  
**Parent:** RUN656 (`0.338.268`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** source-only review candidate; not production-certified

## Implementation

- Testnet alone no longer enables Pi earnings payout request intake, payout execution or automatic execution when their environment flags are unset.
- Explicit `false` remains an operator kill switch. Explicit `true` is still subject to the separate Testnet network/sandbox/Production fence.
- The payout process endpoint independently requires both execution and auto-execution approval.
- The execute worker retains its own execution gate.
- The Testnet profile keeps payout requests, execution and automatic execution disabled. This is intentional because the current request endpoint reserves funds immediately. A non-reserving request/approval workflow is needed before request intake can safely be enabled independently of execution.
- RUN656 Discovery, Connect and Match integrity work is inherited unchanged.

## Live Testnet findings

- Supabase project `jhlsjnmfpakvibuuoygx` is ACTIVE_HEALTHY on PostgreSQL 17.12.0, region `eu-west-1`.
- Remote migration history: 256 rows, latest `20261203024545`. Source inventory: 274 canonical migrations. The raw difference is 18, but the source contains documented generated-version aliases and the remote history contains a duplicate RUN406 row. Reconcile each source-version/name/effect pair; do not bulk-apply the arithmetic difference.
- Live public schema: 173 tables, all RLS-enabled; source migration contract: 184 executable tables.
- 37 RLS-enabled/no-policy informational findings were inspected; all 37 have no direct client-role table privileges for `anon` or `authenticated`. No blanket policies were added.
- Read-only catalog checks found no public tables without RLS and no SECURITY DEFINER functions without a fixed `search_path`.
- Supabase advisors reported no warning- or critical-severity findings. Unused indexes were not removed based solely on low-traffic Testnet counters.
- `gh_domain_outbox` and `gh_outbox_enqueue` are absent; RUN598/RUN655/RUN656 outbox prerequisites are not installed. RUN656 migration remains unapplied.
- No deployed Supabase Edge Functions were returned. `pg_cron` and `pg_net` are available but not installed. No extension, function, cron or database mutation was made.
- Vercel `greenhaven` project uses Node 24.x and its latest `testnet` deployment is READY at commit `81a553dd81182530b7dc8a70c48fdcd2fd7c4ac1`; it predates this RUN657 local source archive. Latest build log reports successful completion; no error/fatal runtime logs were returned for the last 50 minutes.
- The `testnet` Preview environment initially enabled Pi payout request, execution and auto-execution. RUN657 changed all three flags to `false` and read back the saved values. The existing READY deployment was not redeployed, so the code changes in this archive are not live there yet. Production environment variables were not changed.
- Vercel flagged `GHC_OPERATOR_RECONCILE_KEY` with a `readable-secret` annotation. Its value was not decrypted; review visibility and rotate if outside the intended operator boundary.

## Validation performed

- RUN657 static contract: 7/7.
- RUN657 runtime test: PASS.
- RUN444: 10/10; RUN450: 17/17; RUN451: 6/6; RUN512: 48/48.
- RUN656 static contract: 35/35; RUN656 discovery/relationship runtime: PASS.
- Full repository `npm run verify:static`: **PASS**, 8,883 PASS lines and zero FAIL lines, including the final RUN657 gate and legacy compatibility checker repairs.
- Prebuild dry-run discovered 613 checks; no actual prebuild executed.
- Modified route TypeScript syntax check passed; RUN312 repair contract 28/28.

## Not certified

- Node 24.15.x is unavailable; npm registry DNS failed with `EAI_AGAIN`. The installed dependency tree is incomplete.
- Full TypeScript typecheck, ESLint, Next.js production build and npm audit were not run successfully.
- PostgreSQL SQL acceptance and pgbench concurrency harnesses were not executed.
- Android, desktop, Pi Browser and multi-account E2E were not run.
- No Supabase migration or financial operation occurred during this validation pass. A subsequent Testnet-only RUN641 application is recorded in `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`; no GitHub push or Vercel deployment accompanied that follow-up.

## Release boundary

RUN657 is not production-certified. RUN547 remains the accepted baseline. Mainnet is untouched. All migrations remain subject to source/history reconciliation, disposable database rehearsal and explicit target approval.
