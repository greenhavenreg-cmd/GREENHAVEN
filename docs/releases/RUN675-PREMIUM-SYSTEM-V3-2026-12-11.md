# RUN675 — Premium System V3 and cross-product UI architecture

**Release candidate:** `0.338.269` (kept unchanged because existing release contracts pin this version)  
**Base:** RUN674 product-wide experience candidate  
**Scope:** shared user-facing design language, reusable product chrome, accessibility and interaction consistency.

## Implemented

1. Added `app/gh-premium-system-v3.css` as the final presentation layer after the existing design and product experience layers.
2. Added consistent light/dark emerald, violet and gold semantic tokens, border treatment, radii, elevation and focus colour.
3. Standardized app-wide heading rhythm, keyboard focus visibility, form focus states, disabled-control affordances, tab strips, progress indicators, status announcements, dialogs and media placeholders.
4. Standardized card surfaces and interactive card feedback without introducing aggressive motion or hover-only functionality.
5. Applied shared product-world tokens to feed, profile, messaging, communities, marketplace and rewards surfaces.
6. Added stable `data-gh-design-system="v3"` hooks to each principal user-facing screen root (including the message inbox and thread separately).
7. Refactored `SurfaceIntro` into a semantic reusable section with a real heading, contextual Lucide icon support, tone-aware icon treatment, consistent spacing and a stable surface hook.
8. Refined `EconomyActionStrip` with a shared interactive-card contract and more consistent icon tile geometry.
9. Registered the RUN675 focused check in `verify:static` and `prebuild:checks`.
10. Added this release report.

## Architecture and product behaviour boundaries

- The shared stylesheet is a presentation layer; existing domain components remain the owners of data fetching and behaviour.
- Reusable product chrome is centralized in `components/ghc/ui/product-surface.tsx` rather than duplicated per screen.
- No fake loading completion, fabricated activity, fabricated reviews, invented task progress, or synthetic achievement unlocks were introduced.
- No reward values, XP rules, GHC issuance, wallet balance, Pi payment, payout, settlement, withdrawal, or transaction authority was changed.
- No Supabase migration/data change, Vercel environment change, deployment, or GitHub push was performed.

## Verification

- RUN675 premium system v3: **17/17 passed**.
- RUN674 product experience v2: **14/14 passed**.
- RUN673 five-section experience: **12/12 passed**.
- RUN663 experience quality: **19/19 passed**.
- JSX safety: **1,298 files scanned, passed**.
- Prebuild manifest parsed successfully: **630 checks discovered**, RUN675 registered as check 630.
- CSS brace balance and import ordering verified.

## Remaining production gates

A full Next.js production build, TypeScript typecheck, full lint, complete prebuild execution, Playwright visual regression, and real Pi Browser/Android acceptance were not completed. The project still requires Node `^24.15.0`; this environment is not a substitute for the production runtime. The candidate is not deployed or production-certified.

## Next architecture work recommended

The next implementation stage should be a feature-by-feature domain audit with a screen/data/action matrix, then close real server-backed gaps in notifications, task lifecycle, mission validation, creator tools, saved content, marketplace fulfilment and user privacy controls. Any new earning rules require explicit server-side policy, abuse controls, ledger integration, idempotency and reconciliation before they can be shown as claimable rewards.
