# RUN532 — Wallet and Welcome Experience Refinement

Package: `0.338.185`  
Date: 2026-11-29  
Parent: user-designated RUN529 (`0.338.182`) source archive

## Delivered

- Balance-first wallet overview with recent activity attached directly beneath the balance hero.
- GHC activity preview for sent, received, credited and pending ledger entries; Pi payment and payout history remain separate.
- Existing full history, search, filters, details, transfer, request, receive, withdrawal and authorization flows retained.
- Secondary insights and bonus information moved away from the primary balance hierarchy.
- Neutral sign-in presentation with no provider branding, provider wording or technical diagnostics in the user-facing sign-in screen; the environment-gated local preview action remains available.
- Daily per-account welcome moment after authenticated Home is reached, once per local calendar day.

## Safety and verification

No authentication implementation, server authorization, financial route, ledger, payout, withdrawal, payment, database schema or migration was changed. Official GreenHaven and GHC artwork remains unchanged. Focused RUN532 contract 12/12; RUN400 sign-in UX 3/3; RUN522 wallet/re-consent 10/10; RUN524 Success Moments 34/34. Full `npm run verify:static` passes. The supported-runtime production build is not certified in this environment. Node 24.15.0 and dependency-backed build are still required. No remote deployment or database mutation occurred. Production remains NOT APPROVED.
