# RUN607 — Ecosystem directory product redesign

**Parent source:** RUN606 / `0.338.236`
**Scope:** Customer-facing Ecosystem directory, category navigation, service-card presentation, Coming Soon information density, responsive review coverage.

## What changed

- Replaced the technical Pi capability/diagnostics panel and staking implementation notes on the Ecosystem directory with a clean service-discovery experience.
- Replaced the duplicated Featured + category catalogue with a category-first directory. Each category is a navigable folder; opening it reveals its services, with a clear path back to all categories.
- Preserved global search and added category-scoped search behavior while a folder is open.
- Reworked category and service tiles with consistent icon containers, restrained category accent colors, compact typography, consistent card heights, subtle hover/focus states, and clearer availability labels.
- Responsive grids use two columns on narrow phones, three at tablet widths, and four on wide screens. The service grid uses a slightly tighter card size than the category grid.
- Removed customer-facing engineering roadmap details, track counts, workstream labels, release-gate notes, and internal environment/capability diagnostics from the Coming Soon experience. Coming Soon remains clearly unavailable and informational.
- Kept the canonical service registry, active service destinations, Events, Services, Impact History, and Field Research routes intact. No service status was promoted and no unavailable destination was opened.
- Updated responsive E2E navigation to test the category-folder → Community service → back-to-category path.
- Added `scripts/check-run607-ecosystem-directory-redesign.mjs` to both `verify:static` and `prebuild:checks`.

## Design research applied

- NICE Design System: mobile-first responsive grids, consistent spacing, nested grid composition, and grouping content by priority.
- Shopify navigation guidance: keep primary navigation concise and use nested categories for larger catalogues.
- Baymard mobile category research: use intermediary category pages to expose subcategories as the primary content and avoid burying them beneath promotional/auxiliary material.
- GSMA AgriTech UX Design Guidebook: familiar interaction patterns, consistent reusable components, and a coherent color/icon language.

References:
- https://design-system.nice.org.uk/foundations/grids-and-layout/
- https://www.shopify.com/blog/ecommerce-ux
- https://baymard.com/research-articles/mobile-app-ux-trends
- https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2025/10/AgriTech-UX-Design-Guidebook.pdf

## Safety and release boundaries

- No database migrations, API routes, payment flows, Pi SDK calls, wallet behavior, GHC ledger code, balances, reward authority, or membership entitlement logic changed.
- All 43 registry services remain present: 16 Active and 27 Coming Soon.
- The 30-track engineering plans remain in internal source documentation/planning modules; they are no longer rendered in the customer-facing service directory.
- Coming Soon services remain non-interactive at the canonical registry and server release gate.

## Validation

- RUN607 Ecosystem directory redesign: **10/10**.
- RUN305 quiet-premium interface: **12/12**.
- Ecosystem thirty-track coverage: **15/15**.
- Ecosystem service registry runtime test: **43 services / 10 categories / 16 Active / 27 Coming Soon — passed**.
- Charity Impact release gate: **14/14**.
- Events release gate: **14/14**.
- Field Research foundation: **22/22**.
- Services directory release gate: **10/10**.
- RUN304 search/filter regression gate: **30/30**.
- RUN455 Events/Services integration: **13/13**.
- RUN456 Impact History release gate: **8/8**.
- Creator Tools safety gate: **13/13**.
- TypeScript TSX transpile diagnostics: **0** for the Ecosystem screen and responsive E2E spec.

A full dependency install, whole-repository TypeScript typecheck, browser execution, and Next.js production build were not run in this environment because `node_modules` is not present. The E2E path has been updated but still requires execution in CI or a browser-enabled environment.

**Status:** Implemented in source; focused gates pass; not production-certified and not deployed.
