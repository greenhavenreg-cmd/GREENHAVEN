# RUN605 — Vercel Hobby deployment blocker repair

**Parent candidate:** RUN604 / 0.338.236
**Status:** source-level compatibility repair; deployment still requires operator-configured GitHub Actions secrets and a fresh push.

## Confirmed hosted failure

Vercel project `greenhaven` (team plan: Hobby) rejected the Git-linked deployment before the Next.js build because `vercel.json` registered `/api/internal/matching/outbox-worker` with `*/5 * * * *`. Vercel's deployment error stated that Hobby supports only daily Cron schedules. The GitHub push was received; this was not a Git integration trigger failure or a Next.js compiler error.

## Repair

- Removed only the five-minute matching outbox entry from `vercel.json`; retained the daily stale-hold maintenance Cron.
- Added `.github/workflows/matching-outbox-worker.yml` to invoke the same protected worker every five minutes using GitHub Actions, with no Vercel plan upgrade required.
- The worker's existing `CRON_SECRET` bearer check and timing-safe comparison remain unchanged. The worker still processes one bounded batch of 25 and preserves its transactional outbox/retry semantics.
- Added `scripts/check-run605-hobby-cron-compat.mjs` and wired it into both `prebuild:checks` and `verify:static`. Updated RUN598's contract test to require the GitHub scheduler instead of a Vercel Cron.

## Required operator configuration

1. In GitHub repository Settings → Secrets and variables → Actions → Secrets, create `CRON_SECRET` with the exact same value configured as the Vercel **Preview** environment variable. It must be at least 32 characters. Do not commit the value.
2. Create `VERCEL_PROTECTION_BYPASS` using the deployment-protection bypass secret generated in Vercel project settings. The connected Vercel project has SSO protection enabled for previews, so the worker request must include the `x-vercel-protection-bypass` header. Do not commit this value.
3. Optional: create the Actions variable `GREENHAVEN_APP_URL` with the HTTPS URL of the current `testnet` branch deployment alias. The workflow currently falls back to the observed branch alias `https://greenhaven-git-testnet-greenhavenreg-5659.vercel.app`.
4. The repository default branch is `testnet`, so the scheduled workflow is eligible to run there. Ensure the workflow file is present on that branch.
5. Push this candidate to `testnet`. Confirm Vercel creates a new deployment, then check the GitHub Actions `Matching outbox worker` run.

## Validation limits

This source archive cannot prove that the new GitHub workflow has run or that Vercel now builds successfully. No deployment was triggered from this local workspace, no GitHub secrets were changed, and no Vercel environment variables were read or modified.
