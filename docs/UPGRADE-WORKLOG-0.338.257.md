# RUN645 — Economic integrity and referral attribution hardening

**Candidate:** `gh-connect@0.338.257`  
**Base:** RUN644 (`0.338.256`)  
**Accepted baseline:** RUN547 (`0.338.200`) remains unchanged.  
**Date:** 2026-12-07

## Scope

RUN645 builds on the existing economic architecture instead of creating a second wallet or reward ledger. It covers referral attribution integrity and audits the server-authoritative boundaries for registration bonuses, curation rewards, marketplace listing fees, marketplace commission and earnings.

### Referral attribution

- New migration `20261207140000_run645_referral_attribution_concurrency.sql` serializes attribution attempts by referred account using a transaction-scoped advisory lock.
- Exact retries using the original referral code are idempotent.
- A different inviter/code after attribution returns `ALREADY_ATTRIBUTED`; an existing attribution is no longer misreported as a successful retry for an unrelated code.
- Self-referral, disabled codes, bounded input and service-role-only RPC execution are preserved.
- Referral status now includes the database aggregate's blocked/reversed reward count, and the referral card explains that count without presenting blocked amounts as earnings.
- Existing RUN397 reward quality policy remains unchanged: 5% of verified qualifying VIP GHC charges, maximum 25 GHC per reward and 50 qualifying referrals per referrer per rolling 30 days. Settlement remains feature-gated.

### Economic boundaries verified

- Registration bonus remains a one-time, server-derived PI earnings ledger credit, explicitly operator-enabled and Pi Testnet-only. The 100 PI campaign still fails closed until the matching migration/policy is installed.
- Curation strips client authority, requires explicit per-vote consent before any redistribution contribution, and persists vote/reward/GHPV through the canonical atomic RPC.
- Marketplace listing fee ignores client-supplied fee fields, uses server policy, and requires verified durable settlement for an approved non-zero fee before activation.
- Marketplace commission remains the canonical fixed 500 bps policy; environment overrides do not change it.
- Pi payout execution, Mainnet, and wallet consent gates are not enabled or weakened.

## Validation

- Required build runtime remains Node.js 24.15.0 (the available execution container used Node.js 22.16.0).

- `scripts/check-run645-economic-integrity.mjs`: **21/21** source-contract assertions passed.
- Migration inventory regenerated: **269** migration files; 125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 141 REVIEW_REQUIRED.
- `node scripts/generate-migration-inventory.mjs --check`: passed.
- SQL catalog/ACL acceptance added at `supabase/tests/run645_referral_attribution_acceptance.sql`; not executed against a database.

## Important limits

This is a source-level verification scope only; static assertions do not establish live database, payment-provider, browser or deployment correctness.

- RUN645 migration is REVIEW_REQUIRED and has not been applied to Supabase.
- No live PostgreSQL concurrency rehearsal, migration rehearsal, wallet transaction, provider payment, or marketplace order was executed.
- Full TypeScript typecheck, Next production build, Pi Browser/mobile E2E, and deployment were not certified in this environment.
- No GitHub push, Supabase mutation, Vercel deployment, Mainnet action, or payout execution was performed.
- RUN547 remains the user's accepted baseline; RUN645 is a source-only candidate.
