# CURRENT BUILD CONTEXT — RUN693

**Current source version:** `0.338.274`  
**Current review candidate:** RUN693 (`0.338.274`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN693 keeps the Matching transactional-outbox worker on a five-minute schedule, but the scheduler is GitHub Actions rather than Vercel Schedules. Vercel rejected the five-minute Preview schedule because the project's observed schedule jitter window is 15 minutes. The worker remains `GET /api/internal/matching/outbox-worker`, retains timing-safe bearer `CRON_SECRET` authorization, and is called by `.github/workflows/matching-outbox-worker.yml` every five minutes. The workflow also uses the Vercel Preview protection-bypass header; it requires GitHub Actions secrets `CRON_SECRET` and `VERCEL_PROTECTION_BYPASS`. Optional repository variable `GREENHAVEN_APP_URL` may be set to the verified branch alias `https://greenhaven-testnet-git-testnet-greenhavenreg-5659.vercel.app`. GitHub scheduled execution is best-effort and may be delayed by GitHub; the configured cadence remains five minutes and no application delivery interval was relaxed.

The matching worker is not declared in `vercel.json` Cron or Schedules. The existing daily financial stale-hold Cron remains unchanged. The worker schedule must remain operationally gated until the RUN598 outbox migration is reviewed and safely applied on Testnet; source configuration alone does not enable database delivery. Never disable Vercel Preview protection or weaken the worker's bearer-secret check to make the scheduler work.

Testnet remains the first-to-live environment. Testnet and Mainnet retain one shared source tree, product version and feature definitions, with separate Pi apps, Vercel projects, Supabase projects, credentials, wallets and migration histories. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`. RUN693 is a source review candidate, not accepted or production-certified. No Supabase migration, database mutation, payout, wallet operation or Mainnet promotion is authorized by this scheduler correction. PostgreSQL 17 integration/concurrency, a successful Vercel Testnet Preview deployment, observed scheduled worker execution, and browser/device/Pi Browser acceptance remain outstanding until separately verified.

**Historical-record precedence:** This file is the authoritative current build context for this source candidate. Earlier prompts, conversation summaries, archived build notes, historical source-of-truth snapshots and older upgrade worklogs are historical records only; they are superseded wherever they conflict with this current build context and the current `docs/SOURCE_OF_TRUTH.md`. They must not be treated as instructions to restore an older version, release status, environment boundary or implementation decision.

This current build context explicitly supersedes historical prompts/worklogs for release and implementation decisions.
