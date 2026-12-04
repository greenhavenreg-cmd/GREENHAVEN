# RUN611 — Cart account-switch gate repair

Date: 2026-12-04  
Base: GreenHaven 0.338.236 RUN610 (RUN609 navigation/Ecosystem baseline plus RUN610 overlay typography gate repair)

## Build-log diagnosis

The Vercel deployment from commit `e60dced` passed RUN465 and the first 44 prebuild checks, then stopped at RUN458 check 5. The checker searched `components/ghc/app.tsx` for `IdentityService.subscribe(syncCartBadge)`, but the shared header cart badge had been refactored into `components/ghc/premium-surface-actions.tsx`. That component already subscribed to `IdentityService`; the assertion was stale and pointed at a component that no longer owned the badge.

## Changes

- Updated RUN458 to inspect the actual `PremiumSurfaceActions` owner.
- Added explicit assertions for the canonical identity subscription, clearing the previous account's badge count before reading the newly active cart namespace, and unsubscription on unmount.
- Updated the badge identity-transition handler to clear the old count and immediately resync from `getMarketplaceCart()`, which resolves the current verified canonical account namespace.
- Kept cart storage keyed only by a server-verified canonical GreenHaven identity. Pi provider UIDs remain excluded. Anonymous/local-studio cart remains separate.
- Checkout namespace/idempotency fences and server-authoritative price, inventory, seller and payment controls are unchanged.

## Verification

- `node scripts/check-run458-marketplace-cart-account-isolation.mjs`: **10/10 passed**.
- Existing first 108 prebuild checks executed in a local diagnostic run and passed. The diagnostic stopped at check 109 because this extracted working tree had no installed `typescript` package.
- The project's official prebuild runner correctly refused the local Node 22.16.0 runtime; package engine requires `^24.15.0`. Vercel log runtime is Node 24.22.3.
- `npm ci --legacy-peer-deps` did not complete within the available local execution window; it emitted engine warnings for the local Node 22.16.0 runtime. No dependency lockfile changes were made.
- Full 577-check prebuild, TypeScript check, Next.js production build, browser/device verification and live Testnet verification remain required on Node 24 with dependencies installed.

## Outstanding project-wide audit items

- Resolve the 23 reported npm audit findings with a reviewed, reproducible lockfile update; do not use `npm audit fix --force` blindly. High-risk compatibility review is required for `pi-backend`/Stellar SDK payment flows and Zod major-version changes.
- Verify deployed RLS, grants, policy behavior and service-role isolation independently in both Testnet and Mainnet Supabase projects; static source coverage is not proof of deployed posture.
- Run the full prebuild/typecheck/lint/production build and browser/device regression suite under Node 24.22.x.
- Validate GitHub Actions five-minute matching scheduler secrets and Vercel protection bypass in the target repository; source checks do not prove secrets are configured.
- Exercise account switching, sign-out/sign-in, cart persistence and checkout recovery in Pi Browser against Testnet; no live transaction or payment was initiated by this repair.
