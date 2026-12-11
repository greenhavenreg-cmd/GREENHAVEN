# RUN683 — Mainnet project isolation and mobile product-shell refinement

Date: 2026-12-11
Baseline: user-supplied `GREENHAVEN-0.338.269-RUN682-PI-MAINNET-COMPLIANCE-2026-12-11-1.zip`
Package version: `0.338.269`

## Why this run exists

A 110-second Pi Browser preview recording showed that RUN681's visual polish did not yet amount to a product-level transformation. The small six-destination mobile navigation, repeated tile patterns, weak content hierarchy and utility-like empty states still needed work. RUN683 improves the actual shared navigation shell rather than claiming a CSS audit proves the whole product is premium.

## Implemented

- Added a Mainnet deployment profile identity (`GH_DEPLOYMENT_PROFILE=mainnet`) and browser-visible Mainnet network identity.
- Hardened `resolvePiSandbox`: a Mainnet profile now rejects a Testnet network, explicit sandbox mode, or non-Production Vercel environment instead of inheriting preview/local sandbox behavior.
- Added `config/mainnet-release-contract.json` as the release contract for independent Pi Portal app registration, Vercel project, Supabase project, credentials, storage and migration history.
- Added `supabase/mainnet/README.md` describing the Mainnet database boundary and a strict no-auto-apply/no-replay migration policy.
- Added `scripts/check-run683-mainnet-isolation.mjs` and `npm run check:run683-mainnet-isolation` (13 checks).
- Refined the real shared bottom-navigation presentation for phone and desktop: larger touch targets, clearer active destination, legible labels, better spacing and safe-area handling. Existing destination IDs, click handlers and navigation routes are unchanged.
- Mainnet server policy now hard-locks Pi-only commerce even if an environment override tries to disable it. GHC transfers and transfer requests, utility purchases, GHC membership activation, GHC-priced listing writes and GHC marketplace settlement are rejected by Mainnet API routes. Pi-priced listing orders are preflighted against the authoritative listing record.

## Pi documentation references reviewed

- Register App: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Production App Access: https://developers.minepi.com/docs/build-first-app/Production
- Launching on Pi Mainnet: https://developers.minepi.com/docs/build-first-app/Launch
- Platform APIs: https://developers.minepi.com/docs/api-reference/Platform
- Payments: https://developers.minepi.com/docs/accept-payment/Payments
- Mainnet Listing Requirements: https://pi-apps.github.io/pi-sdk-docs/getting-started/MainnetListing
- Pi Trademark Usage: https://minepi.com/blog/pi-trademark-usage/

Pi explicitly requires separate Developer Portal apps for Testnet and Mainnet because network selection is immutable. Each project must also have its own network-specific app URL and credentials. Mainnet listing requirements include Pi authentication, Pi-only transactions, professional functional UX, data minimization and trademark-safe branding. The listing guidance is a policy reference; final eligibility remains a Pi review decision.

## Verification

- Mainnet profile guard: 11/11
- Mainnet isolation contract: 16/16
- RUN681 Atlas experience: 16/16
- RUN680 media/storage experience: 11/11
- Secret-pattern scan: zero findings
- Documentation hygiene: PASS

Known blocker: marketplace order creation has a Pi-currency preflight but still needs an atomic PI-currency predicate inside the reservation RPC under the listing row lock. A reviewed Mainnet-only SQL migration and concurrency rehearsal are required. Existing GHC-priced listings also need a reviewed conversion/retirement policy before listing.

Not performed: full Node 24.15.0 install/typecheck/lint/build, real Mainnet Pi Browser transaction, Developer Portal account verification, live database migration, Supabase Storage provisioning, device screenshot acceptance, GitHub push/PR merge or production promotion.

## Release boundary

This is a local working candidate, not a Mainnet deployment or Pi listing certification. The Mainnet environment template contains placeholders for Portal-issued identifiers and secrets. The actual Mainnet Portal app, domain verification, app wallet and multisig approval, dedicated Vercel project and dedicated Supabase database must be independently confirmed. No migration or money-moving operation was executed.
