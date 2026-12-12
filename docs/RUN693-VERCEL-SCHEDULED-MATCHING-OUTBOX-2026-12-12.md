# RUN693 — Vercel-native Testnet matching-outbox scheduling

- Product version: `0.338.274`
- Release train: `RUN693`
- Parent source: RUN692 (`0.338.273`)
- Scope: Testnet scheduler configuration and source-of-truth records only.

## Changes

- Add a Vercel Schedules static path target named `matching-outbox-worker`.
- Preserve the existing five-minute cadence and invoke the worker with GET.
- Retain the existing timing-safe `CRON_SECRET` authentication.
- Remove the GitHub Actions scheduled workflow; GitHub Actions no longer needs a copy of `CRON_SECRET` or `VERCEL_PROTECTION_BYPASS`.
- Retain the existing production-only legacy Vercel Cron entry for financial stale-hold maintenance without adding it to Preview schedules.

## Testnet activation

Vercel static schedules in Preview branches start inactive. Once the new Testnet Preview deployment exists, enable the schedule for the `testnet` branch:

```sh
vercel schedules enable matching-outbox-worker --git-branch testnet
```

Then inspect the schedule and its execution history for that branch. A source declaration or successful deployment alone does not prove that the schedule is enabled or has run. Do not enable or promote a Production schedule as part of this Testnet change.

## Security and release boundary

The worker route continues to reject requests without a matching bearer `CRON_SECRET`; no auth bypass was added. The Testnet Preview secret was confirmed present in Vercel configuration, but its value was not read or disclosed. No Supabase migration, database mutation, payout, wallet operation, or Mainnet promotion is part of RUN693.

## Verification status

Source-level regression checks are updated to require the Vercel Schedules configuration and removal of the GitHub Actions worker workflow. GitHub CI, successful Vercel Preview deployment, Preview schedule activation and an observed worker execution must be verified after the branch commit. RUN693 remains a review candidate until those checks and the existing PostgreSQL 17 and browser/device acceptance gates pass.
