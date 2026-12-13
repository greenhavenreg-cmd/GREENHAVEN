# RUN606 — RUN547 prebuild assertion repair

**Parent:** RUN605 / 0.338.236
**Scope:** Correct a stale static assertion only; no application runtime, database, authentication, payment, wallet, or GHC ledger behavior changed.

## Failure observed

Vercel successfully cloned the `testnet` branch and began `npm ci` and the project prebuild checks. The build stopped at `scripts/check-run547-discovery-community-second-pass.mjs` with:

`AssertionError: RUN547 focused gate is registered in static and prebuild pipelines`

The assertion required `verify:static` and `prebuild:checks` to *start* with `check-run549-home-feed-community-hardening.mjs`. RUN605 correctly prepended the Hobby Cron compatibility, matching outbox, and RLS checks to both command chains, so the RUN549 check was no longer the first command. The assertion therefore failed despite the required checks remaining registered in both pipelines.

## Repair

Changed only the RUN547 check's pipeline-registration assertion. It now verifies that:

- the dedicated `check:run547-discovery-community-second-pass` package script retains its exact command;
- RUN547's checker is present in both `verify:static` and `prebuild:checks`;
- RUN549's home/feed/community hardening checker is also present in both pipelines.

The assertion no longer incorrectly depends on command ordering. No checks were removed, skipped, weakened, or bypassed.

## Validation

`node scripts/check-run547-discovery-community-second-pass.mjs` — **52/52 passed** on the repaired source tree.

The full 575-check prebuild and Next.js production build have not yet been rerun in Vercel. This repair addresses the exact failure shown in the 08:23:30 log; further checks may expose additional independent issues.
