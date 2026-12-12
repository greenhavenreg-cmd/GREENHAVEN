# CURRENT BUILD CONTEXT — RUN693

**Current source version:** `0.338.274`  
**Current review candidate:** RUN693 (`0.338.274`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN693 replaces the Matching transactional-outbox worker's GitHub Actions scheduler with a Vercel Schedules path target. The schedule is declared as `matching-outbox-worker`, runs every five minutes, and sends GET requests to `/api/internal/matching/outbox-worker`. The existing worker retains its timing-safe `CRON_SECRET` authorization check. The Testnet Preview `CRON_SECRET` variable was confirmed present in the Vercel Preview environment for branch `testnet`; its value was not retrieved or disclosed. GitHub Actions no longer needs `CRON_SECRET` or `VERCEL_PROTECTION_BYPASS` for this worker.

Vercel static schedules in Preview branches are initially inactive. After the matching Testnet Preview deployment exists, the schedule must be enabled for branch `testnet` with `vercel schedules enable matching-outbox-worker --git-branch testnet`. This activation is separate from source configuration and must be verified in Vercel schedule state/execution history. The existing legacy Cron entry for financial stale-hold maintenance remains unchanged and production-only; it is intentionally not added to the Testnet Preview schedule set.

Testnet remains the first-to-live environment. Testnet and Mainnet retain one shared source tree, product version and feature definitions, with separate Pi apps, Vercel projects, Supabase projects, credentials, wallets and migration histories. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`. RUN693 is a source review candidate, not accepted or production-certified. No Supabase migration, database mutation, payout, wallet operation or Mainnet promotion is authorized by this scheduler change. PostgreSQL 17 integration/concurrency, a successful Vercel Testnet Preview deployment, schedule activation/execution, and browser/device/Pi Browser acceptance remain outstanding until separately verified.

**Historical-record precedence:** This file is the authoritative current build context for this source candidate. Earlier prompts, conversation summaries, archived build notes, historical source-of-truth snapshots and older upgrade worklogs are historical records only; they are superseded wherever they conflict with this current build context and the current `docs/SOURCE_OF_TRUTH.md`. They must not be treated as instructions to restore an older version, release status, environment boundary or implementation decision.

This current build context explicitly supersedes historical prompts/worklogs for release and implementation decisions.
