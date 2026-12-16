# CURRENT BUILD CONTEXT — RUN693

**Current source version:** `0.338.274`  
**Current review candidate:** RUN693 (`0.338.274`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN693 preserves the Matching transactional-outbox worker's five-minute cadence using Supabase Cron (`pg_cron`) and `pg_net`, not Vercel Schedules or GitHub Actions. The Testnet-only operational SQL is versioned at `supabase/ops/testnet_matching_outbox_cron.sql`; it calls `GET /api/internal/matching/outbox-worker` on the verified Testnet Preview alias every five minutes. Request authentication remains timing-safe bearer `CRON_SECRET`; Vercel Preview protection remains enabled and is bypassed only by a dedicated automation-bypass header. Both values are stored encrypted in Supabase Vault under `gh_testnet_matching_outbox_cron_secret` and `gh_testnet_vercel_preview_bypass`; no secret values are committed. The cron job and HTTP responses must be monitored through `cron.job_run_details` and `net._http_response`.

The matching worker is not declared in `vercel.json` Cron or Schedules, and the legacy GitHub Actions schedule has been removed. The existing daily financial stale-hold Vercel Cron remains unchanged. The Supabase Cron worker may process events only after the RUN598 outbox migration is applied and the Vercel Testnet Preview has its server-only `SUPABASE_SERVICE_ROLE_KEY`. Source configuration alone does not prove delivery. Never disable Vercel Preview protection or weaken the worker's bearer-secret check.

Testnet remains the first-to-live environment. Testnet and Mainnet retain one shared source tree, product version and feature definitions, with separate Pi apps, Vercel projects, Supabase projects, credentials, wallets and migration histories. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`. RUN693 is a source review candidate, not accepted or production-certified. No Mainnet migration, payout, wallet operation or promotion is authorized by this scheduler correction. PostgreSQL 17 integration/concurrency, successful Testnet Preview health/readiness, an observed successful Supabase Cron HTTP response, and browser/device/Pi Browser acceptance remain outstanding until separately verified.

**Historical-record precedence:** This file is the authoritative current build context for this source candidate. Earlier prompts, conversation summaries, archived build notes, historical source-of-truth snapshots and older upgrade worklogs are historical records only; they are superseded wherever they conflict with this current build context and the current `docs/SOURCE_OF_TRUTH.md`. They must not be treated as instructions to restore an older version, release status, environment boundary or implementation decision.

This current build context explicitly supersedes historical prompts/worklogs for release and implementation decisions.
