# GreenHaven 0.338.180 — RUN527

## Platform-wide checkout hardening

- Extends the shared internal payment orchestrator to messaging premium purchases, preserving the GHC-only catalog policy and existing server-owned product pricing.
- Keeps GHC and PI as independent accounting authorities; the PI earnings debit remains append-only, idempotent, serialized with payout mutations, and service-role-only.
- Keeps the PI earnings debit migration in `REVIEW_REQUIRED / HOLD_VALIDATION`; no live database, Testnet, Mainnet, wallet, payout, or provider configuration was changed.
- Regenerates canonical migration inventories and synchronizes package, lockfile, and in-app release identity.

## Verification

- Platform checkout static contract: 22 assertions passed.
- Pi payment scope: 7/7 passed.
- Success Moments regression: 37/37 passed.
- Marketplace order transparency: 12/12 passed.
- Migration inventory, clean migration naming, and static migration release-readiness checks passed.
- Full `npm run verify:static` passed.
- Full typecheck/build remains unverified: runtime is Node 22.16.0 while this project requires Node 24.15.0; dependencies are not installed in this environment.
