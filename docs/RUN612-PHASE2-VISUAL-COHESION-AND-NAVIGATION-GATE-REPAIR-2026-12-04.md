# RUN612 — Phase 2 visual-cohesion and navigation gate repair

Date: 2026-12-04  
Base: RUN611 cart account-switch gate repair  
Application version: 0.338.236  
Status: focused source repair; not a production approval

## Reported failure

The Vercel log reported `scripts/check-phase2-visual-cohesion.mjs` failing at prebuild check 141/577. The checker expected the retired `NAV_ITEMS` entry `{ id: "discover", icon: Compass, label: "Discover" }` and an obsolete bottom-navigation ID sequence.

The current RUN609 shell intentionally uses six bottom destinations — Feed, Marketplace, Ecosystem, Community, Messages and Profile. Discover is a trailing header shortcut after Cart. Cart retains its live item-count badge. Therefore the failure was a stale quality-gate contract, not evidence that the Discover destination was missing from the application.

## Changes

- Updated the Phase 2 visual-cohesion gate to assert the canonical six bottom destinations and the Cart-then-Discover header actions, including the Discover route to the existing `discover` tab.
- Reconciled related stale navigation assertions in Pass 36, Pass 38, Pass 40 and the 50 Essential Upgrades gate.
- Updated the platform navigation contract constant to match the canonical bottom-navigation IDs.
- Updated current project-truth and source-of-truth documentation to describe the visible shell accurately.
- Updated the legacy Phase 6 shell-navigation checker to assert the current six-item shell and header shortcut rather than the retired five-item arrangement.
- No application navigation behaviour was changed by this repair. No database migrations, wallet/ledger logic, Pi payment flow, membership authority, or financial policies were changed.

## Focused verification

- Phase 2 visual cohesion: 13/13
- RUN609 navigation rebalance: 10/10
- RUN458 marketplace cart account isolation: 10/10
- Pass 36 system integrity: 8/8
- Pass 38 data-contract hardening: 12/12
- Pass 40 feed reconciliation: 12/12
- 50 Essential Upgrades: 50/50
- Phase 6 shell/navigation: 27/27
- Prebuild manifest parser: 577 checks discovered; dry-run only

## Limits and remaining release gates

The full 577-check prebuild was not executed in this environment: the available local runtime is Node 22.16.0, while the project requires Node `^24.15.0`, and the archive has no installed `node_modules`. The successful dry-run validates discovery/parsing and count only; it is not a test pass. A clean Node 24.15+ install must run the official prebuild, typecheck, lint and production build.

This source inspection does not prove deployed Supabase RLS/grants, production secrets, GitHub Actions scheduler secrets, Pi Browser Testnet flows, or live Vercel deployment. The existing dependency audit findings must also be re-evaluated against a fresh `npm audit --json` from the clean Node 24 environment. Do not use `npm audit fix --force` as a substitute for compatibility review.

**Release status: NOT APPROVED.** This is a targeted repair candidate pending the full gates above.
