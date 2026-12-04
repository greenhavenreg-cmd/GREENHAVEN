# RUN578 — Phase 1 Foundation Audit

**Baseline:** RUN577 planning archive embedding RUN576 source (`gh-connect@0.338.224`)  
**Status:** IN PROGRESS — foundation increment delivered; platform discovery and acceptance remain open.

## 1. Evidence-based source inventory

The archive contains 3,743 ZIP entries. Source-tree inventory from the supplied archive:

| Area | Files | Interpretation |
|---|---:|---|
| `app/` | 316 | App Router files, layouts, routes and styles |
| `app/api/**/route.*` | 290 | API route handlers (not 290 distinct domain APIs) |
| `components/` | 221 | UI components |
| `lib/` | 637 | Domain, service, state, security and utility modules |
| `docs/` | 799 | Current and historical documentation |
| `supabase/` | 289 | Migrations, functions and database-related assets |

Counts are inventory evidence only; they do not prove that every path is mounted, released, healthy or independently addressable.

## 2. Confirmed architecture findings

1. `app/layout.tsx` is the global CSS entry point. Before RUN578 it imported `globals.css`, `gh-premium-overhaul.css`, `gh-executive-premium.css`, `gh-wallet-premium.css`, and `gh-success-moment.css`.
2. `app/page.tsx` composes the application shell through `GHConnectApp` and its provider tree. Screen ownership must be traced from this mounted shell and actual route navigation, not inferred from component filenames.
3. `components/ghc/screens-complete.tsx` identifies itself as deprecated and is not the production shell owner.
4. `lib/design-system.ts` already exposed legacy spacing, radius, typography, surface, button, layout, z-index, motion and accessibility helpers. Several referenced CSS properties were declared later in `globals.css`; compatibility must be preserved during migration.
5. `app/globals.css` is the large legacy/runtime stylesheet. Additional premium layers are additive and overlapping; RUN578 therefore adds aliases and opt-in primitives rather than broad selector overrides.
6. `app/gh-executive-premium.css` defines its own ink, muted, line, surface, radius, shadow and easing tokens. `gh-premium-overhaul.css` defines premium spacing, card radius and focus. Wallet and success-moment layers retain domain-specific tokens. These are not yet consolidated; future phases must migrate consumers deliberately.
7. `components/ghc/app.tsx` imports `lib/navigation/destinations.ts`. A repository scan found no runtime imports of `lib/navigation/primary-tabs.ts`; its four-item tab list diverges from the canonical destination catalogue and is now marked deprecated, not deleted.
8. `lib/navigation/service-registry.ts` explicitly distinguishes ACTIVE, BETA, COMING_SOON and UNAVAILABLE. Those states must remain visible and truthful.
9. `docs/CURRENT_BUILD_CONTEXT.md` previously named RUN571 as the current review candidate. RUN578 updates the candidate lineage while retaining RUN547 as the accepted archive; RUN578 is not production-approved.

## 3. RUN578 foundation implementation

- `lib/design-system/tokens.ts`: typed semantic token contract for color, spacing, radii, type, motion and layout.
- `app/gh-design-system.css`: runtime aliases mapped to existing GreenHaven variables, light/dark semantic mapping and opt-in `gh-ds-*` primitives. No broad restyle is applied.
- `components/ghc/design-system/primitives.tsx`: semantic page, section heading, surface, metric and content-state wrappers. These are presentation-only; domain logic and authoritative values remain outside.
- `app/layout.tsx`: imports the foundation stylesheet directly after `globals.css` and before existing premium layers.
- `lib/design-system.ts`: re-exports the new token contract while retaining all previous exports.
- `lib/navigation/primary-tabs.ts`: marked deprecated pending a full compatibility and deep-link audit.
- `scripts/check-run578-phase1-foundation.mjs`: non-bypass source contract gate, registered in `prebuild` and `verify:static`.

## 4. Architecture decision record — navigation

**Decision:** `lib/navigation/destinations.ts` is the runtime destination catalogue for the mounted shell because `components/ghc/app.tsx` imports it. `lib/navigation/primary-tabs.ts` is a divergent legacy declaration with no runtime imports found in the source scan. It is retained and deprecated, not removed, until the full deep-link and test-fixture scan proves deletion safe.

**Compatibility rules:** preserve destination aliases, overlay destinations, canonical IDs, visible bottom-nav behavior and service status. Do not merge the divergent four-tab list into the six-destination shell. Do not turn COMING_SOON or UNAVAILABLE services into active navigation targets.

## 5. Remaining Phase 1 work

- Exhaustively enumerate mounted routes, shell destinations, overlays, tabs, modals, drawers, admin surfaces and public routes.
- Trace every production-visible screen through components, providers, hooks, domain services, API routes, RPCs, tables, storage buckets, realtime events and background workers.
- Build ownership and data-classification maps for all API route groups and product/service registry entries.
- Audit CSS specificity, duplicate tokens, legacy classes, theme presets, forced-colors behavior and actual contrast.
- Migrate selected surfaces onto shared primitives and remove duplication only with visual and behavior regression evidence.
- Capture baseline visual snapshots and performance measurements.
- Run supported Node 24.15.x dependency-backed typecheck, lint and production build; then browser, keyboard, screen-reader and physical-device acceptance.

## 6. RUN579 continuation

RUN579 extends the opt-in foundation with 44px minimum interaction dimensions, focus-color fallback, increased-contrast and forced-colors handling. It adds a reproducible source inventory for App Router pages/layouts, API route handlers, service-registry statuses and CSS files. See `docs/phase2/RUN579-PLATFORM-DISCOVERY-INVENTORY.md` and `docs/UPGRADE-WORKLOG-RUN579-2026-12-03.md`. These checks do not establish mounted-screen coverage or runtime accessibility; those remain open.

## 7. Safety and release status

No database schema, RLS policy, RPC, production data, provider credentials, GitHub remote or Vercel deployment was changed. No business logic, financial calculation, account permission or user-data contract was intentionally changed. RUN578 is a review candidate only. RUN547 remains the previously accepted archive until the owner accepts a later release.
