# Current build context — RUN661 comprehensive audit follow-up (2026-12-09)


## Latest working candidate — RUN679 Mainnet compliance and deployment stabilisation (11 December 2026)

RUN679 is the current GitHub review candidate on `fix/run679-mainnet-compliance-readiness-20261211` and is tracked in PR #7. It preserves package version `0.338.269` because historical release-contract checks pin that version. It hardens Pi-only Mainnet marketplace, community and membership transaction rails; prevents Testnet-only payout health/cron RPCs from running on Mainnet while outgoing payments remain disabled; fixes the stale CSS inventory check; and records the applied Mainnet-only policy/index cleanup. It is **not merged, deployed or production-certified**. Dependency audit findings (23 total, including 2 critical and 14 high), Mainnet Storage buckets (zero found), Pi Developer Portal verification, app-wallet approvals, real Pi U2A acceptance, and Node 24.15.x build/typecheck/lint remain outstanding. RUN547 (`0.338.200`) remains the user's previously accepted baseline until explicitly superseded.


RUN661 (`0.338.269`) is the latest source-only audit follow-up, derived from RUN660/RUN659/RUN657 (`0.338.269`). RUN547 (`0.338.200`) remains the accepted user baseline.

**Current source version:** `0.338.269`  
**Current review candidate:** RUN661 (`0.338.269`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Release gates remain open:** Node 24.15.x dependency-backed typecheck, lint/build, disposable PostgreSQL acceptance and browser/device E2E. RUN661 adds strict stale-hold maintenance RPC parsing and regenerates the migration inventory after detecting source-manifest drift. It inherits RUN660 typed financial transfer error-code normalization and explicit Marketplace RPC privilege revocations while retaining RUN657’s Testnet operator-flag defaults: Pi earnings payout request intake, payout execution and automatic execution are fail-closed unless explicitly enabled. The processing endpoint independently requires both payout execution and auto-execution approval. The dedicated Testnet profile keeps all three flags disabled because the current request endpoint reserves funds immediately; do not enable request intake until a reviewed non-reserving request/approval workflow and settlement/release worker are available.

RUN656 remains inherited: pair-locked connection request/accept/decline/block transitions; same-transaction connection outbox producers; guarded notification insertion under the canonical pair lock; durable pass suppression; privacy-gated Nearby/location ranking; Marketplace API-backed service discovery; and blocked/muted suppression across Discovery. RUN642 social integrity remains in the inherited foundation; see `docs/RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md`. RUN645 referral attribution concurrency remains part of the economic baseline; see `docs/UPGRADE-WORKLOG-0.338.258.md`. Its migration `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` is REVIEW_REQUIRED and unapplied. RUN655's 13 Community, Chat, Wallet/GHC, Rewards, Membership and Pi payment outbox producer contracts remain inherited and unapplied. RUN598 is also not present in the connected Testnet history; `gh_domain_outbox` and `gh_outbox_enqueue` are absent. Do not apply RUN656 before the full RUN598/RUN655 prerequisite chain is reconciled and rehearsed.

## Prior connected Testnet inspection snapshot (2026-12-08; not revalidated in RUN660)

- Connected Supabase project: `jhlsjnmfpakvibuuoygx`, ACTIVE_HEALTHY, PostgreSQL 17.12.0, `eu-west-1`.
- Remote migration history: 256 rows, latest `20261203024545`. Source inventory: 274 canonical migrations. Known generated-version aliases and a duplicate RUN406 history row mean the raw 18-row count difference is not a safe migration queue. Exact source/history/effect reconciliation is required.
- Live public schema: 173 tables; all 173 have RLS enabled. Source migration contract counts 184 executable tables.
- Supabase reports 37 informational RLS-enabled/no-policy findings. All 37 were checked and have no direct `anon` or `authenticated` SELECT/INSERT/UPDATE/DELETE grants; they remain server-only. No generic policies were added.
- Zero public tables without RLS; zero SECURITY DEFINER functions without a fixed `search_path`; no warning- or critical-severity advisor findings. Informational unused-index findings remain for workload-based review only.
- No deployed Edge Functions were returned. `pg_cron` and `pg_net` are available but not installed. No live extension/worker/scheduler changes were made.
- Vercel `greenhaven` uses Node 24.x; latest `testnet` deployment is READY at commit `81a553dd81182530b7dc8a70c48fdcd2fd7c4ac1`, which predates RUN657. The latest build completed successfully and no error/fatal runtime logs were returned for the last 50 minutes. The three Pi earnings payout request/execution/auto-execution Preview variables were changed from `true` to `false` and read back successfully. This is configuration-only until a new deployment; the existing deployment was not redeployed. Production variables were not changed. Vercel marked `GHC_OPERATOR_RECONCILE_KEY` with a `readable-secret` annotation; review visibility without exposing its value.
- Vercel/GitHub connector discovery did not return the project/repository in this session. No remote source or deployment was modified.

## Validation and open gates

RUN660 project hardening checks 18/18 and transfer error normalization runtime tests pass. RUN661 stale-hold boundary checks 10/10 and runtime contract tests pass; project-truth now passes 11/11 and all four generated migration inventory files are synchronized. The SECURITY DEFINER source ACL audit passes for 609 declarations; the RUN650 Marketplace migration now contains explicit revocations for the 12 RPCs that were previously represented only in a dynamic grant loop. RUN657 payout gate static checks 7/7 and runtime tests pass. RUN444 10/10, RUN450 17/17, RUN451 6/6, RUN512 48/48, RUN656 35/35 plus runtime PASS. The inherited RUN659 prebuild manifest had 613 commands: 611 passed individually; the TypeScript-dependent checker could not load `typescript` because dependencies are absent, and the Node runtime gate correctly rejected Node 22.16.0. RUN660 adds two hardening checks and the SECURITY DEFINER ACL audit, making 616 commands; the three new checks passed. The full `npm run verify:static` attempt exceeded the execution window. A captured 2026-12-08 npm audit artifact reports 23 findings (2 critical, 14 high, 6 moderate, 1 low); fresh dependency audit and remediation remain required.

The environment is Node 22.16.0, while the project requires Node ^24.15.0. npm registry DNS resolution failed (`EAI_AGAIN`), leaving dependencies incomplete. Full `tsc --noEmit`, ESLint, Next.js production build and dependency audit are not certified. PostgreSQL/psql/pgbench are unavailable; SQL acceptance and concurrency harnesses were not run. Android, desktop, Pi Browser and multi-account E2E remain outstanding.

No Supabase migration, SQL mutation, payout, Pi/GHC transfer, GitHub push or Vercel deployment occurred. Mainnet is untouched. RUN547 remains the accepted baseline; RUN660 is not production-certified. See `docs/RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md`.

CURRENT BUILD CONTEXT supersedes conflicting historical prompts and worklogs. Older RUN documents remain lineage evidence only.


## RUN661 follow-up

The privileged stale-hold maintenance route now validates RPC records and identifiers before enqueueing reviews or querying Pi, accepts atomic amounts only as exact safe integers, and caps matured-reward query responses at 512 KiB. The generated source migration manifest drift was repaired from the 274 canonical SQL files; no migration was applied. The static verification command reached RUN652 before timing out; the RUN653–RUN661 tail gates passed separately. The environment has Node 22.16.0 and no project dependencies, so Node 24.15.x typecheck/lint/build remain unverified.
