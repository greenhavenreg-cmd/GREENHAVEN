# Upgrade worklog — 0.338.181 / RUN528

1. Continued from the generated RUN527 candidate while retaining the user-designated RUN524 archive as the source-of-truth baseline.
2. Extended `CheckoutPurpose` with distinct community-create and listing-activation fee purposes and mapped them to the existing GHC spend event vocabulary.
3. Routed database-backed GHC pilot fee settlement through `executePlatformInternalSpend`; preserved server-derived fee amounts, stable references, and the existing explicitly enabled memory fallback.
4. Extended PI earnings-spend purpose validation and the held candidate migration allowlist for the new fee categories. Direct Pi provider intents remain a separate verified payment path.
5. Added `executePlatformAtomicPurchase` as a coordinator wrapper and used it for membership while preserving `ghc_purchase_membership` as the atomic GHC debit-plus-entitlement authority.
6. Added regression assertions for fee purpose mapping, fee adapter routing, and membership atomic delegation.
7. Regenerated migration inventory manifests after the candidate migration description changed; all 251 migration files remain classified and the PI debit migration remains `REVIEW_REQUIRED / HOLD_VALIDATION`.
8. No live database migration, provider setting, Testnet/Mainnet payment activation, or production deployment was performed.
9. Digital/service internal-balance adapters and generic refund automation remain deliberately unimplemented until each domain's durable order, fulfillment, cancellation, and refund authorities can be wired without creating a second source of truth.
10. Verification is source-level/static only in this environment; Node.js 24.15.0 with installed dependencies is required to complete typecheck, lint and production build.
