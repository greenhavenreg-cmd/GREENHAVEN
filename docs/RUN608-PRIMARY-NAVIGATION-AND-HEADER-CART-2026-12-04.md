# RUN608 — Primary Navigation Reorder and Header Cart

Date: 2026-12-04
Base: GreenHaven 0.338.236 RUN607
Scope: primary shell navigation and shared header actions only.

## Navigation

The visible bottom navigation is now ordered:

1. Feed (Home)
2. Ecosystem
3. Discovery
4. Messages
5. Profile

The Communities shortcut and Cart shortcut are no longer bottom-navigation items. Communities remains reachable through existing social/community surfaces and deep links. Existing `PRIMARY_TABS` and route/deep-link compatibility are retained; Ecosystem remains an existing full-screen surface.

The shared bottom navigation renderer is used by both the normal app shell and the Ecosystem surface, so users can switch directly from Ecosystem to Feed, Discovery, Messages, or Profile without first returning to another screen.

## Header actions

The previous Ecosystem header action is replaced in-place with Cart (`ShoppingCart`). Marketplace browse remains a separate header action (`ShoppingBag`), and the notification bell remains present. Cart opens the existing marketplace `cart` bucket, not the browse bucket. The item-count badge remains live across cart-change, window-focus, and identity-switch events.

## Integrity

No changes were made to Pi authentication, GHC wallet authority, transaction processing, ledger/RLS policies, payment settlement, or rewards issuance. No new service was activated.

## Verification

- Phase 6 shell/navigation checker: 27/27 passed.
- TypeScript transpilation/syntax: `components/ghc/app.tsx`, `components/ghc/premium-surface-actions.tsx`, and `e2e/responsive-screen-review.spec.ts` — zero diagnostics.
- Full repository typecheck, browser E2E, Next.js production build, and live deployment were not run in this environment.
