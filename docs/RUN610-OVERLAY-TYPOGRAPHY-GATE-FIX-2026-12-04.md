# RUN610 — Overlay typography gate fix

Date: 2026-12-04
Base: GreenHaven 0.338.236 RUN609

## Vercel failure addressed

The RUN609 Vercel build passed its navigation, Ecosystem, deployment compatibility, RLS static coverage, RUN547 and earlier checks, then stopped at prebuild check 33/577:

`RUN465 overlay semantics and control labels` — `no 8px/9px text remains (3)`.

The three matches were compact UI text in:
- `components/ghc/premium-surface-actions.tsx`: cart quantity badge.
- `components/ghc/greenhaven-ecosystem-screen.tsx`: service status badge and Available label.

## Change

Raised those three text sizes from 9px to 10px. No layout, navigation, service registry, status, route, wallet, Pi payment, GHC ledger, authentication, database, or release policy was changed. The existing RUN465 accessibility/typography gate remains enabled and unchanged.

## Verification

- `node scripts/check-run465-overlay-semantics-and-control-labels.mjs` — passed.
- `node scripts/check-run609-navigation-rebalance.mjs` — 10/10 passed.
- `node scripts/check-run607-ecosystem-directory-redesign.mjs` — 10/10 passed.

The complete 577-check prebuild, TypeScript project check, Next.js production build, and browser/device verification have not been run as part of this narrow repair. This package is a repair candidate, not a deployment certification.
