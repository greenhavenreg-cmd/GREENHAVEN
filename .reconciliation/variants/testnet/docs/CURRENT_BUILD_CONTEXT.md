# CURRENT BUILD CONTEXT — RUN725

**Current source version:** `0.338.285`  
**Current review candidate:** RUN734 (`0.338.285`), carrying RUN733 wallet A2U/readability repair and RUN733R1 release-parity corrections  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN725 carries forward the RUN700 six-plan release controls and adds the visual-experience implementation candidate and candidate identity on top of RUN699 Plan 6 packaging and RUN698 Plan 5 verification. It carries forward the RUN695 Testnet four-flag A2U payout gate and route-level Mainnet RPC-isolation regression. The Matching transactional-outbox worker retains its five-minute Supabase Cron cadence using `pg_cron` and `pg_net`. The Testnet-only operational SQL is versioned at `supabase/ops/testnet_matching_outbox_cron.sql`; it calls `GET /api/internal/matching/outbox-worker` on the verified Testnet Preview alias every five minutes. Request authentication remains timing-safe bearer `CRON_SECRET`; Vercel Preview protection remains enabled and is bypassed only by a dedicated automation-bypass header. Both values are stored encrypted in Supabase Vault under `gh_testnet_matching_outbox_cron_secret` and `gh_testnet_vercel_preview_bypass`; no secret values are committed. The cron job and HTTP responses must be monitored through `cron.job_run_details` and `net._http_response`.

The matching worker is not declared in `vercel.json` Cron or Schedules, and the legacy GitHub Actions schedule has been removed. The existing daily financial stale-hold Vercel Cron remains unchanged. The Supabase Cron worker may process events only after the RUN598 outbox migration is applied and the Vercel Testnet Preview has its server-only `SUPABASE_SERVICE_ROLE_KEY`. Source configuration alone does not prove delivery. Never disable Vercel Preview protection or weaken the worker's bearer-secret check.

Testnet remains the first-to-live environment. Testnet and Mainnet retain one shared source tree, product version and feature definitions, with separate Pi apps, Vercel projects, Supabase projects, credentials, wallets and migration histories. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`. RUN725 is a local source review candidate, not accepted or production-certified. Plan 2 patch integration is carried forward in this candidate; Plans 1, 3, 4 and 5 remain open. The base `testnet` commit passed full GitHub CI on Node 24.15.0, including dependency installation, static verification, RLS, security-definer ACL, typecheck, lint, production safety scan and Next.js build. The modified RUN725 file set still requires its own full CI. RUN700 packaging remains blocked until Plans 1–5 close. No Mainnet migration, payout, wallet operation or promotion is authorized by this candidate. The live environment, migration, deployment and missing Mainnet schema/storage blockers are detailed in the RUN697 Plans 1–4 report. PostgreSQL 17 integration/concurrency, correctly branch-scoped Testnet Preview deployment, Mainnet deployment recovery, and browser/device/Pi Browser acceptance remain outstanding until separately verified.

**Historical-record precedence:** This file is the authoritative current build context for this source candidate. Earlier prompts, conversation summaries, archived build notes, historical source-of-truth snapshots and older upgrade worklogs are historical records only; they are superseded wherever they conflict with this current build context and the current `docs/SOURCE_OF_TRUTH.md`. They must not be treated as instructions to restore an older version, release status, environment boundary or implementation decision.

This current build context explicitly supersedes historical prompts/worklogs for release and implementation decisions.


## RUN725 audit update — 2026-12-13

The package, lockfile and in-app release version are synchronized at `0.338.283`; release parity and Mainnet contract carry the same product version. This does not close release Plans 1–5. Current connector inspection finds both connected Supabase projects inactive and their IDs do not match the canonical project references in the migration policy (`jhlsjnmfpakvibuuoygx` Testnet and `zvxymzwahfafeuyxvpzz` Mainnet). Treat the connector bindings as stale/misbound until the intended project targets are independently confirmed; do not rewrite migration history or repoint either environment based only on project display names. The connected Vercel project is still linked to `euclidaboGH/GH-CONNECT`, while this source context names `greenhavenreg-cmd/GREENHAVEN` as canonical. No deployment or database mutation is authorized.


## RUN733 Vercel build-log correction — 2026-12-13

The first Vercel prebuild failure was a stale release-contract productVersion: package.json was 0.338.285 while release/mainnet/release-contract.json still declared 0.338.283. RUN733R1 synchronizes the active release identity across package, app release, release parity, both Mainnet release-contract copies and release-plan status. This is metadata parity only; it does not approve Mainnet promotion, enable Mainnet A2U, apply migrations, or alter financial state.


## RUN734 source-of-truth contract repair — 2026-12-13

The RUN733R1 Vercel prebuild reached check 30/663, then RUN578 Phase 1 failed because `docs/SOURCE_OF_TRUTH.md` still identified RUN700 / version 0.338.283 rather than the active 0.338.285 candidate and accepted RUN547 baseline. RUN734 updates the active source-of-truth heading and status record; the checker remains unchanged. This documentation-only correction does not establish a full build pass or production approval. All remaining prebuild checks, typecheck, lint, Next.js production build, GitHub branch reconciliation, and Testnet wallet/A2U acceptance remain outstanding. No migration or live financial operation is authorized; Mainnet withdrawal remains disabled pending explicit user approval.
