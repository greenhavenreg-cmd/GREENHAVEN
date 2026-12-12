# RUN693 — Five-minute Testnet matching-outbox scheduling

- Product version: `0.338.274`
- Release train: `RUN693`
- Parent source: RUN692 (`0.338.273`)
- Scope: Testnet scheduler configuration and source-of-truth records only.

## Scheduler decision

Vercel rejected the five-minute Preview Schedule because the project's observed schedule jitter window is 15 minutes. The previous GitHub Actions scheduler also had no configured repository secrets and its scheduled runs did not provide dependable five-minute execution. Matching notification delivery must not be relaxed to 15 minutes. RUN693 therefore uses Supabase Cron (`pg_cron`) plus `pg_net`, which supports the required five-minute cadence and can securely read request credentials from Supabase Vault.

## Changes

- Keep `GET /api/internal/matching/outbox-worker`, bounded outbox batches, and timing-safe bearer `CRON_SECRET` authorization unchanged.
- Schedule `gh-testnet-matching-outbox-worker` with Supabase Cron at `*/5 * * * *`, targeting only the verified Testnet Preview alias.
- Store the Testnet `CRON_SECRET` and Vercel automation-bypass secret in Supabase Vault; the operational SQL reads them at execution time and contains no credential values.
- Keep Vercel Preview deployment protection enabled; requests use the dedicated automation-bypass header.
- Remove the Matching worker from Vercel Schedules and GitHub Actions. The existing daily financial stale-hold Vercel Cron remains unchanged.

## Operational requirements

The Testnet Supabase project must have `pg_cron`, `pg_net`, and Supabase Vault enabled. The required Vault secret names are `gh_testnet_matching_outbox_cron_secret` and `gh_testnet_vercel_preview_bypass`. The operational SQL is `supabase/ops/testnet_matching_outbox_cron.sql`. Verify the named job in `cron.job`, scheduled executions in `cron.job_run_details`, and HTTP outcomes in `net._http_response`. No secrets belong in GitHub, source control, or user-visible logs.

The Vercel Preview requires the server-only `SUPABASE_SERVICE_ROLE_KEY` for the worker's privileged Supabase REST/RPC calls. The Preview URL, Supabase URL, and `CRON_SECRET` are configured separately; a missing service-role key causes the worker to fail closed until the project owner adds the Testnet key to Vercel Preview for branch `testnet`. The worker schedule must not be considered operational until an HTTP 2xx response is observed after this credential is configured.

## Security and release boundary

No public worker route, auth bypass, or protection disablement was added. No Supabase migration, database mutation, payout, wallet operation, or Mainnet promotion is part of the scheduler correction. Only the scheduler extensions, Vault secrets, and Testnet cron job are configured; Mainnet remains untouched.

## Verification status

RUN598 and RUN605 regression checks require the five-minute Supabase Cron SQL, Vault-backed secrets, canonical worker path, and absence of Vercel/GitHub matching schedules. GitHub CI and Vercel Preview must pass on the consolidated branch commit. The job must then be observed with a successful HTTP response; source declaration alone does not prove the worker ran. RUN693 remains a review candidate until Testnet health/readiness, PostgreSQL 17 integration/concurrency, and browser/device/Pi Browser acceptance pass.
