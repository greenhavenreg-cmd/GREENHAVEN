# RUN529 — Internal checkout reversal foundation

Package: `0.338.182`  
Date: 2026-11-29  
Parent candidate: RUN528 (derived from user-designated RUN524 source archive)

## Delivered

- Added `executePlatformInternalRefund`, a server-only transport that preserves GHC four-decimal and PI seven-decimal precision and calls separate asset-specific RPCs.
- Added `ghc_platform_purchase_refund`: locks the same `ghc_balance:` namespace as spend/withdrawal, binds the refund to an original posted `spent` row, rejects reference payload conflicts, and caps cumulative reversals at the original debit. It appends a positive `purchased` row marked `PLATFORM_PURCHASE_REFUND`, which is included in the existing posted-ledger balance projection.
- Added `gh_earnings_platform_purchase_refund`: locks the same `gh_earnings:` namespace as PI spends/payout reservations, binds to an original available system debit, uses `related_entry_id`, appends an available `reverse` entry, and caps cumulative reversal at the original debit. This uses the existing PI balance projection's `reverse` treatment.
- Both functions are service-role-only; no client table/RPC permissions were granted.

## Mandatory domain contract

The refund transport is not a general route and does not itself authorize a refund. A domain adapter must first durably cancel/revoke the purchased entitlement or delivery, prove ownership of the original purchase, determine the refundable amount from server-side records, and pass a stable refund reference. Ambiguous outcomes must retry with that same reference. Refunds of seller-settled or already-consumed goods/services require a separate domain policy and are not enabled by these RPCs.

## Safety / release state

Migration is `REVIEW_REQUIRED / HOLD_VALIDATION`. No database migration was applied; no live Testnet/Mainnet/provider configuration or deployment was changed. Disposable PostgreSQL execution, full refund-vs-fulfillment concurrency rehearsal, and domain-specific digital/service fulfillment adapters remain release gates. Production remains NOT APPROVED.
