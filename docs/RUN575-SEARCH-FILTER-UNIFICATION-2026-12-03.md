# RUN575 — Search and filter unification across released surfaces

**Parent source:** RUN574 (`gh-connect@0.338.224`)  
**Candidate status:** review-only; RUN547 remains the explicitly accepted baseline.  
**Production status:** NOT APPROVED.

## Scope

Audited the Home/Feed search and personalization controls against the active Discovery, Matches, Communities, Connection Requests, Messages, Marketplace, Events, Services, Rewards, Membership, Ecosystem directory and Global Search surfaces. The goal was to reuse the same shared interaction contract without replacing each domain's authoritative query, sort, pagination, privacy or permission rules.

## Changes

- Added `components/ghc/filtering/ghc-search-field.tsx`, a shared forwarded-ref native search input with a 120-character default ceiling, preserved caller-specific limits, `autocomplete=off`, mobile search keyboard hint, spellcheck disabled, accessible label fallback and stable instrumentation attribute.
- Migrated existing search controls to the shared field across the twelve audited released surfaces, plus shared conversation/search components, Settings and Share Sheet so those reusable controls do not diverge.
- Kept each module's controlled query state and existing server/local filtering logic. No new client-side source of truth or duplicate query state was introduced.
- Upgraded Events and Services directory search/category controls to the shared `FilterPanel` workspace, with persistent search, collapsible facets, truthfully labelled loaded-page counts, active-filter counts, removable filter chips and clear-all behavior. Empty Events/Services pages now distinguish “no matches on this batch” from an exhausted search when more pages remain.
- Hardened `FilterPanel` count presentation by clamping invalid/negative/fractional values and only presenting finite result counts. Disclosure labels now announce the panel name and active-filter count; the options region is explicitly labelled.
- Added `scripts/check-run575-search-filter-unification.mjs` and registered it in both `verify:static` and `prebuild:checks`.
- Updated the older RUN303 static assertion to verify the sanitized active-count contract rather than the superseded raw `activeCount` expression.

## Preserved domain behavior

- Feed query, personalization, feed tabs, saved/following/community filters and cursor invalidation remain owned by the Feed.
- Discovery keeps its people/object categories, intent preferences, online/presence behavior, visibility gates and cancellable directory requests.
- Matches and Connection Requests retain their existing relationship-state and server-authority boundaries.
- Communities retains privacy/category/attention filters, account-scoped preferences and server-side pagination.
- Messages keeps conversation-scoped server search and inbox search semantics.
- Marketplace retains currency-specific numeric price ranges, listing type, delivery and date filters; no mixed-currency comparisons were introduced.
- Events and Services continue to send query/category filters to their existing authenticated server endpoints, with cancellation and pagination intact.
- Rewards and Membership search remain scoped to their existing ledger/benefit data and do not alter reward or purchase authority.
- Global Search retains its existing categories, debouncing, stale-request cancellation and privacy/block filtering.

## Validation

- RUN575 search/filter unification: **24/24**.
- RUN303 filter/search density: **25/25**.
- RUN304 filter/search release: **30/30**.
- RUN546 Discovery/Community depth: **40/40**.
- RUN547 Discovery/Community second pass: **52/52**.
- Events release gate: **14/14**.
- RUN455 Events/Services release gate: **13/13**.
- RUN481 search-status truth: **10/10**.
- RUN549 Home/Feed/Community hardening: **12/12**.
- RUN573 engagement roster pagination: **13/13**.
- RUN574 unique post viewers: **9/9**.
- TypeScript transpile-only syntax scan: 211 TS/TSX files scanned, zero syntax diagnostics.
- Full `npm run verify:static`: **passed**. Prebuild dry-run: **545 checks discovered**, including the RUN575 gate.

## Limits and deployment boundary

The archive has no `node_modules`, the available runtime is Node 22.16.0 while the project requires Node 24.15.0, and no browser/device environment was run. Therefore a dependency-backed TypeScript check, ESLint, full Next.js production build, live API/browser acceptance and visual responsive review remain outstanding. The focused source checks do not prove live endpoint behavior or hosted search indexes.

No SQL migration, database write, Supabase mutation, secret change, GitHub push or Vercel deployment was performed. Existing project release version remains `0.338.224`; RUN575 is a source review increment, not a production release. RUN547 remains the accepted baseline until the user explicitly approves a newer candidate.
