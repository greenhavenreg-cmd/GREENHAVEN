# RUN613 — Pass 26 personalized-home navigation gate repair

Date: 2026-12-04
Base: RUN612 / GreenHaven 0.338.236

## Vercel failure addressed

The Vercel prebuild stopped at check 213/577 in `scripts/check-pass26-personalized-home.mjs` because its navigation assertion expected the obsolete sequence `Home → Messages → Communities → Cart → Profile`. The application had already moved to the canonical six-item bottom navigation: Feed, Marketplace, Ecosystem, Community, Messages, Profile, with Cart and Discovery in the header.

This was a stale source assertion, not a missing home-personalization feature. The assertion now validates the exact canonical `NAV_ITEMS` IDs and labels in order.

## Related stale gates reconciled

Updated the same obsolete app-navigation assertion in Pass 24, Pass 25, and Pass 27. Updated the Phase 2 architecture checker to validate the canonical bottom navigation and the real header-cart-to-marketplace-cart event path, rather than expecting Cart to be a bottom-nav item.

## Focused verification

- Pass 24 journey orchestration: 8/8
- Pass 25 outcome-first home: 9/9
- Pass 26 personalized home: 9/9
- Pass 27 cross-feature experience: 10/10
- Phase 2 architecture decomposition: 17/17

## Scope and safeguards

Only checker assertions and this report were changed. No application runtime code, migrations, wallet/ledger logic, Pi payment flow, auth/session logic, or financial authority was changed. The repair does not certify the complete 577-check prebuild or a Vercel deployment; the next deployment must confirm subsequent checks and the production build.
