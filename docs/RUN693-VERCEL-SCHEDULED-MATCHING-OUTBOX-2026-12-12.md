# RUN693 — Five-minute Testnet matching-outbox scheduling

- Product version: `0.338.274`
- Release train: `RUN693`
- Parent source: RUN692 (`0.338.273`)
- Scope: Testnet scheduler configuration and source-of-truth records only.

## Scheduler decision

The original Vercel Schedules declaration preserved a five-minute cadence but Vercel rejected the Preview deployment because the project's observed schedule jitter window was 15 minutes. Changing matching notification delivery to every 15 minutes would degrade the product, so the cadence was not changed. RUN693 instead uses GitHub Actions scheduled workflows, which support a five-minute cron cadence.

## Changes

- Keep `GET /api/internal/matching/outbox-worker` and the existing bounded outbox batch.
- Invoke the worker from `.github/workflows/matching-outbox-worker.yml` on `*/5 * * * *`, with a manual dispatch path for operator testing.
- Keep the worker's timing-safe bearer `CRON_SECRET` authorization unchanged.
- Keep Vercel Preview deployment protection enabled; the workflow supplies the configured protection-bypass header using a GitHub Actions secret.
- Remove the Matching outbox from Vercel Schedules. The existing daily financial stale-hold Vercel Cron remains unchanged.

## Required GitHub configuration

The repository must have the following Actions secrets configured; values must never be committed or printed:

- `CRON_SECRET` — the same secret configured for the Testnet Preview worker.
- `VERCEL_PROTECTION_BYPASS` — the Vercel Preview deployment-protection bypass secret.

The optional repository variable `GREENHAVEN_APP_URL` may point to the verified Testnet branch alias. The workflow validates that it is the expected HTTPS Preview alias. GitHub scheduled workflows are best-effort and may be delayed during platform load; the configured schedule remains five minutes. No 15-minute delivery interval was introduced.

## Security and release boundary

No public worker route, auth bypass, or protection disablement was added. The worker still rejects requests without the matching bearer `CRON_SECRET`. The workflow fails closed if either Actions secret is absent. No Supabase migration, database mutation, payout, wallet operation, or Mainnet promotion is part of this scheduler correction.

## Verification status

RUN598 and RUN605 regression checks now require the five-minute GitHub Actions workflow, its two secrets, the canonical worker path, and the absence of a Vercel matching Cron/Schedule. GitHub CI and the Testnet Preview deployment must pass on the consolidated branch commit. The workflow must then be observed completing successfully; source declaration alone does not prove the worker ran. The RUN598 outbox migration must be reviewed and safely applied on Testnet before enabling production-like event delivery. RUN693 remains a review candidate until those gates, PostgreSQL 17 integration/concurrency, and browser/device/Pi Browser acceptance pass.


## Testnet schema follow-up

A live read-only schema inspection found that the deployed Testnet block table is `public.ghc_user_blocks` (columns `blocker_id`, `blocked_id`, `created_at`), not `public.gh_user_blocks`. The Matching worker's bilateral-block revalidation query is aligned to the canonical table, and RUN598 regression coverage now asserts the exact name. The Testnet table has RLS enabled, service-role SELECT access, and no direct SELECT grant to `anon` or `authenticated`. No database change was required.
