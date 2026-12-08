# Current build context — RUN657 Testnet payout safety review candidate (2026-12-08)

RUN657 (`0.338.269`) is the latest source-only candidate, derived from RUN656 (`0.338.268`). RUN547 (`0.338.200`) remains the accepted user baseline.

**Current source version:** `0.338.269`  
**Current review candidate:** RUN657 (`0.338.269`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Release gates remain open:** Node 24.15.x dependency-backed typecheck, lint/build, disposable PostgreSQL acceptance and browser/device E2E. RUN657 corrects the shared Testnet operator-flag defaults so Pi earnings payout request intake, payout execution and automatic execution are fail-closed unless explicitly enabled. The processing endpoint independently requires both payout execution and auto-execution approval. The dedicated Testnet profile keeps all three flags disabled because the current request endpoint reserves funds immediately; do not enable request intake until a reviewed non-reserving request/approval workflow and settlement/release worker are available.

RUN656 remains inherited: pair-locked connection request/accept/decline/block transitions; same-transaction connection outbox producers; guarded notification insertion under the canonical pair lock; durable pass suppression; privacy-gated Nearby/location ranking; Marketplace API-backed service discovery; and blocked/muted suppression across Discovery. RUN642 social integrity remains in the inherited foundation; see `docs/RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md`. RUN645 referral attribution concurrency remains part of the economic baseline; see `docs/UPGRADE-WORKLOG-0.338.258.md`. Its migration `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` is REVIEW_REQUIRED and unapplied. RUN655's 13 Community, Chat, Wallet/GHC, Rewards, Membership and Pi payment outbox producer contracts remain inherited and unapplied. RUN598 is also not present in the connected Testnet history; `gh_domain_outbox` and `gh_outbox_enqueue` are absent. Do not apply RUN656 before the full RUN598/RUN655 prerequisite chain is reconciled and rehearsed.

## Full audit snapshot

- Connected Supabase project: `jhlsjnmfpakvibuuoygx`, ACTIVE_HEALTHY, PostgreSQL 17.12.0, `eu-west-1`.
- Remote migration history: 256 rows, latest `20261203024545`. Source inventory: 274 canonical migrations. Known generated-version aliases and a duplicate RUN406 history row mean the raw 18-row count difference is not a safe migration queue. Exact source/history/effect reconciliation is required.
- Live public schema: 173 tables; all 173 have RLS enabled. Source migration contract counts 184 executable tables.
- Supabase reports 37 informational RLS-enabled/no-policy findings. All 37 were checked and have no direct `anon` or `authenticated` SELECT/INSERT/UPDATE/DELETE grants; they remain server-only. No generic policies were added.
- Zero public tables without RLS; zero SECURITY DEFINER functions without a fixed `search_path`; no warning- or critical-severity advisor findings. Informational unused-index findings remain for workload-based review only.
- No deployed Edge Functions were returned. `pg_cron` and `pg_net` are available but not installed. No live extension/worker/scheduler changes were made.
- Vercel `greenhaven` uses Node 24.x; latest `testnet` deployment is READY at commit `81a553dd81182530b7dc8a70c48fdcd2fd7c4ac1`, which predates RUN657. The latest build completed successfully and no error/fatal runtime logs were returned for the last 50 minutes. The three Pi earnings payout request/execution/auto-execution Preview variables were changed from `true` to `false` and read back successfully. This is configuration-only until a new deployment; the existing deployment was not redeployed. Production variables were not changed. Vercel marked `GHC_OPERATOR_RECONCILE_KEY` with a `readable-secret` annotation; review visibility without exposing its value.
- Vercel/GitHub connector discovery did not return the project/repository in this session. No remote source or deployment was modified.

## Validation and open gates

RUN657 payout gate static checks 7/7 and runtime tests pass. RUN444 10/10, RUN450 17/17, RUN451 6/6, RUN512 48/48, RUN656 35/35 plus runtime PASS. The complete static suite passed after legacy checker repairs (8,879 PASS lines, zero FAIL lines); the final suite including RUN657 must be rerun before packaging. `npm run prebuild -- --dry-run` discovered 611 checks only.

The environment is Node 22.16.0, while the project requires Node ^24.15.0. npm registry DNS resolution failed (`EAI_AGAIN`), leaving dependencies incomplete. Full `tsc --noEmit`, ESLint, Next.js production build and dependency audit are not certified. PostgreSQL/psql/pgbench are unavailable; SQL acceptance and concurrency harnesses were not run. Android, desktop, Pi Browser and multi-account E2E remain outstanding.

No Supabase migration, SQL mutation, payout, Pi/GHC transfer, GitHub push or Vercel deployment occurred. Mainnet is untouched. RUN547 remains the accepted baseline; RUN657 is not production-certified.

CURRENT BUILD CONTEXT supersedes conflicting historical prompts and worklogs. Older RUN documents remain lineage evidence only.
