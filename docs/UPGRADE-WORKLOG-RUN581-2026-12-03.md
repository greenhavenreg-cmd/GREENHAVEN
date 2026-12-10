# RUN581 — Phase 1 screen-to-data dependency trace

**Date:** 2026-12-03  
**Package:** `gh-connect@0.338.224`  
**Parent candidate:** RUN580  
**Accepted baseline:** RUN547 (`0.338.200`) remains unchanged.

## Work completed

- Added `scripts/generate-run581-screen-data-trace.mjs`.
- Traversed local import graphs from ten major screen roots: Feed, Discovery, Matches, Messages, Profile, Communities, Settings, Wallet, Marketplace and Ecosystem.
- Captured reachable local source files, literal `/api/*` references, Supabase `.from()` and `.rpc()` call sites, and unresolved local import edges.
- Added a conservative API-path-to-App-Router-route-source cross-check.
- Generated `docs/phase2/RUN581-SCREEN-DATA-DEPENDENCY-TRACE.md`.
- Registered the generator in `verify:static` and added documentation hygiene coverage.

## Source-scan result

- 10 screen roots found.
- 459 unique reachable source files.
- 101 distinct literal API references.
- 0 unresolved local import edges under the scanner's supported resolution rules.

These are scanner outputs, not a claim that all APIs execute or all features are complete. Route references not statically matched require manual review; route source presence does not prove authorization or runtime success. Package imports, fragment-built URLs, SQL transitive dependencies, RLS effectiveness and server-side authorization are outside this scan.

## Next required engineering

1. Review API handlers and auth middleware for every screen path.
2. Trace identity, participant/owner checks, roles, validation, rate/body bounds, idempotency and audit evidence.
3. Map database calls to migrations, RLS, grants, functions and service-role isolation.
4. Inspect media storage ownership and signed URL lifecycle.
5. Prioritize Wallet/Marketplace money and order invariants for deeper transaction/reconciliation review.
6. Add positive and negative authorization integration tests and actual user-journey tests.

## Validation status

- `npm run verify:static` — PASS (exit 0).
- RUN578 Phase 1 foundation — 19/19.
- RUN580 runtime screen map — 6 tab panels, 4 full-screen flows, 15 destinations, 43 service entries.
- RUN581 dependency trace — 10 screen roots, 459 reachable files, 101 literal API references, 0 unresolved local imports.
- RUN562 onboarding contract — 110/110.
- RUN576 deployment preflight — 21/21.
- Documentation hygiene — PASS.

The RUN581 generator completed successfully under the available Node 22.16.0 runtime. Full project verification, TypeScript, ESLint, Next production build and browser/device acceptance have not yet been run for RUN581. The project requires Node 24.15.0 and dependencies must be installed before those gates can be honestly reported. No production database, GitHub repository or Vercel deployment was modified.
