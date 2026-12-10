# RUN614 — Marketplace Cart Navigation Gate Repair

Date: 2026-12-04  
Base: `GREENHAVEN-0.338.236-RUN609` (RUN613 source)

## Scope

Source-gate-only repair for prebuild check 259/577 (`scripts/check-marketplace-cart-upgrade.mjs`). No production runtime behavior was changed.

## Root cause

The checker incorrectly required `bucket: "cart"` to appear in `components/ghc/app.tsx`, describing the Cart entry as a bottom-navigation action. The canonical RUN609 navigation places Cart in the shared header (`PremiumSurfaceActions`); the bottom Marketplace destination opens the browse bucket. The application shell listens for `ghc:open-marketplace`, and the Marketplace screen accepts `bucket: "cart"` and selects that bucket.

## Repair

Updated the source checker to verify the actual navigation contract across the owning files:

1. Header Cart dispatches `ghc:open-marketplace` with `bucket: "cart"` and `source: "header-cart"`.
2. The application shell handles `ghc:open-marketplace`.
3. Marketplace screen accepts and selects the cart bucket.

All existing cart persistence, checkout, payment, Pi handoff, cart-versus-orders and real-inventory assertions remain.

## Focused verification

- `check-marketplace-cart-upgrade.mjs`: 11/11 passed
- `check-run458-marketplace-cart-account-isolation.mjs`: 10/10 passed
- `check-run609-navigation-rebalance.mjs`: 10/10 passed
- `check-run607-ecosystem-directory-redesign.mjs`: 10/10 passed

## Boundary

This is a targeted source-gate repair only. It is not a full 577-check prebuild, runtime build, migration application, operator Testnet receipt, or production certification. Production remains NOT APPROVED until the operator Testnet receipt, migration apply, and runtime build are completed and verified.
