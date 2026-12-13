# RUN590 upgrade worklog — 2026-12-03

## Baseline

- Input archive: `GREENHAVEN-0.338.224-RUN589-PHASE3-CLOSEOUT-PHASE4-DISCOVERY-2026-12-03.zip`
- Package version remains `0.338.224`.
- RUN547 (`0.338.200`) remains the accepted baseline; RUN590 is review-only.

## Phase 4 implementation

1. Added `isWalletSnapshotReconciled` to require all four server-provided ledger invariants before a wallet snapshot is displayable as authoritative.
2. WalletReadProvider rejects an unreconciled snapshot before committing it as ready/server state.
3. Fixed the wallet provider's invalid `local.membershipTier` reference by explicitly setting membership tier to null because Wallet V2 does not expose that field.
4. Removed local/domain wallet balance fallback from the mounted wallet screen for available, pending and locked GHC.
5. Gated the zero-balance empty state on an account-bound, server-confirmed wallet snapshot.
6. Added runtime assertions and source-contract gates.

## Phase 5 start

1. Confirmed the mounted Marketplace screen entry from `components/ghc/app.tsx`.
2. Traced order creation: client price/seller/title/currency/total are ignored; server RPC owns listing price, seller, currency, variant and stock under row lock; idempotency key required.
3. Traced order payment: authenticated buyer ownership, durable order amount/currency, reservation claim and verified-payment recovery path.
4. Confirmed cart storage is a convenience cache scoped to verified canonical account identity; server remains authoritative for settlement.
5. Added Phase 5 start/authority documentation and integrated the new gates into static verification and prebuild checks.

## Verification results

- `npm run audit:run590`: PASS; Phase 4/5 source gate 22/22, wallet reconciliation 6/6, Marketplace order transparency 12/12, cart account isolation 8/8.
- RUN589 account-fence runtime regression: 12/12.
- RUN589 Phase 3 closeout contract: 22/22.
- `npm run verify:static`: PASS; complete ordered static/source regression chain, exit 0.
- `npm run check:jsx`: PASS; 1,224 files scanned.
- Documentation hygiene: PASS.
- `npm run prebuild`: BLOCKED before checks execute because the environment is Node 22.16.0; the project requires Node ^24.15.0.
- Dependency-backed TypeScript, ESLint, Next.js production build, browser/device, accessibility and performance acceptance were not run; `node_modules` is absent.

## Safety

No live wallet/ledger write, payment, withdrawal, payout, inventory/order mutation, database migration, provider call, secret change, scheduler activation, GitHub push or Vercel deployment was performed.
