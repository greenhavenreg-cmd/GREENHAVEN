# RUN647 — Economic operations and financial traceability

## Implemented
- Added authenticated `GET /api/economy/statement`, account-scoped to the resolved user and protected by durable rate limiting.
- Normalizes GHC wallet transactions, PI earnings-ledger movements, referral rewards, curation rewards, seller proceeds and seller payout requests into one chronological statement while retaining each asset's native unit and ledger source.
- Exposes listing-fee and transaction-fee movements when they are recorded in the canonical GHC or PI ledger source metadata; does not invent a separate fee receipt where the underlying payment was not durably recorded.
- Adds `FinancialActivityCenter` to Wallet and reports per-source health and partial availability without manufacturing zero balances.
- The operator integrity diagnostics are visible in Admin → Treasury and contribute to the existing degraded/attention health status; the diagnostics never mutate financial records.
- Extends the existing operator-protected Treasury summary and Treasury screen with read-only reconciliation indicators for missing/mismatched seller proceeds, payout allocation duplication, missing referral ledger references, curation ledger links and pending/failed listing-fee transactions. It reuses the existing treasury financial report for evidence-backed company revenue, seller payouts, PI earnings payouts, cashback, creator tips and GHC ledger movements.
- Reconciliation is diagnostic only: no automatic credit/debit, settlement, refund, fee change, payout, or repair.

## Preserved
- PI and GHC are never added or converted in the statement.
- Existing server-side ledger and payment evidence remain authoritative.
- Marketplace commission policy remains the inherited fixed 500 bps policy; no new rate introduced.
- Listing fees remain governed by existing approved configuration and Testnet policy; no new commercial rate introduced.
- Referral caps, attribution integrity, registration bonus eligibility, curation consent, and payout authorization/execution safeguards are unchanged.
- No migrations added or applied; no Supabase, GitHub, or Vercel mutation performed.

## Validation status
- RUN647 economic operations assertions: 22/22 passed.
- TypeScript syntax transpile: 7/7 modified TypeScript files passed.
- Release hygiene: 17/17 passed; project truth: 11/11 passed; dependency-lock consistency passed; marketplace revenue reconciliation: 10/10 passed.
- Full dependency-aware typecheck was attempted but cannot complete because `node_modules` is absent (React/Next type packages are unavailable). The available runtime is Node 22.16.0, below the project's required Node 24.15.0; the production build was therefore not run.
- Live PostgreSQL acceptance, provider payment reconciliation, browser/Pi Browser E2E: not run in this environment.
