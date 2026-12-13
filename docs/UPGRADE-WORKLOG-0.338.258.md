# RUN646 — Economic overview composition (0.338.258)

Date: 2026-12-07

## Scope

Adds an authenticated, read-only economic overview endpoint at `GET /api/economy/overview`.

The endpoint composes four independently authoritative sources: referral status, registration-bonus status, PI earnings statement, and PI payout readiness. It also exposes the canonical marketplace commission policy and directs clients to the server-side listing-fee quote endpoint.

## Integrity properties

- Requires the authenticated account identity; never accepts a user ID from the request.
- Uses a durable, fail-closed, account-scoped read rate limit.
- Uses `Promise.allSettled` so one unavailable subsystem does not hide healthy sources.
- Reports source availability explicitly; does not fabricate zero balances or claim full completeness when a source fails.
- Explicitly keeps GHC and PI as separate asset rails.
- Read-only: no reward claims, transfers, payouts, fee collection, or ledger mutations.
- Does not alter referral rates/caps, registration bonus policy, marketplace commission, listing fee configuration, or payout execution settings.

## Verification

- `scripts/check-run646-economic-overview.mjs`: 20/20 source-contract checks passed.
- Full project typecheck/build, live PostgreSQL tests, browser E2E, and deployment were not run in this environment.

## Wallet UI wiring

The new `EconomicOverviewPanel` is mounted in Wallet → Insights & benefits. It displays referral counts and GHC reward totals, registration-bonus claimability and campaign target, PI earnings buckets, and payout readiness. It supports manual refresh, aborts stale requests on unmount, and distinguishes unavailable sources from zero values. It does not initiate claims or withdrawals; those remain in their existing dedicated, guarded flows.

Additional verification: panel wiring and presentation contracts bring the RUN646 economic overview checker to 29/29 checks. TypeScript transpile syntax checks passed for the new API route, panel component and modified Wallet screen; dependency-aware typechecking remains outstanding.
