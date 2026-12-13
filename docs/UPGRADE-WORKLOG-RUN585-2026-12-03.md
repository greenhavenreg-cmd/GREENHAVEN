# RUN585 upgrade worklog — complete architecture and design-system audit

**Package:** `gh-connect@0.338.224`  
**Parent:** RUN584 review candidate  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** Review candidate only; Phase 1 remains open.

## Delivered

- Added `scripts/generate-run585-phase1-complete-architecture-audit.mjs` and machine-readable report `docs/phase2/RUN585-ARCHITECTURE-AUDIT-MACHINE-REPORT.json`.
- Expanded static dependency coverage across app, components, lib, features, hooks, providers, contexts, workers, scripts and Supabase Edge Function sources.
- Captured 2,050 source files, 3,972 resolved local import edges, 12 page entrypoints, 290 API route handlers, 222 component source files and 361 named exported component/module symbols and 308 App Router entrypoints.
- Resolved configured TypeScript aliases and non-code import assets; zero unresolved local imports remain in this scan; 19 selector groups occur in multiple stylesheets.
- Surfaced two cyclic dependency groups: the server economy notification/store cycle and the `lib/domains` compatibility/factory cycle.
- Reported one computed dynamic import for manual review. No filename-based client-to-server suspect imports were detected; this is not proof of module safety.
- Profiled all six CSS files imported by `app/layout.tsx`, including selector blocks, `!important`, literal styling declarations and literal value counts.
- Expanded the typed design-token API with semantic muted/input/on-accent/overlay/focus colors, typography weight/line-height tokens and shared z-layer tokens. Runtime values alias the existing Quiet Premium theme variables; no palette replacement or global restyle.
- Added `docs/phase2/RUN585-DESIGN-SYSTEM-MIGRATION-MAP.md` with cascade order, CSS metrics, ownership, migration sequence and acceptance criteria.
- Added architecture checker and `npm run inventory:run585` / `npm run audit:run585`; registered the gate in `verify:static`.

## Validation

- RUN585 architecture gate: **16/16 passed**.
- RUN578 foundation gate: **19/19 passed**.
- RUN582 financial API boundary audit: **34/34 passed**.
- RUN584 architecture authority gate: **21/21 passed**.
- Node syntax checks for RUN585 generator/checker: passed.
- `package.json` parse: passed.

## Findings requiring follow-up

1. Break the server economy notification/store cycle through a lower-level contract/event interface, preserving delivery and transactional semantics.
2. Break the domain factory/compatibility cycle by moving binding contracts into a dependency-neutral interface module; do not use a broad re-export rewrite.
3. Review the one computed dynamic import and its loading/failure behavior.
4. Build complete route → screen → service → API → database → authorization/data-classification ownership links, including feature flags and runtime gates.
5. Continue CSS consolidation page by page. `globals.css` is still the largest cascade surface and the premium/wallet/success styles remain active. No selectors were mass-deleted.

## Limits and release status

This is a static source audit. It does not prove runtime execution, module bundler boundaries, service readiness, SQL/RLS/grant correctness, remote migration state, provider behavior, browser/device acceptance, typecheck, lint, production build or deployment. A complete `npm run verify:static` chain completed successfully once during this push (exit code 0), including the existing regression suite and RUN576 deployment preflight 21/21. After the RUN585 gate was expanded from 14 to 16 assertions and the component inventory was added, a second full-chain attempt reached RUN567 and hit the 240-second execution limit; the final RUN585 gate (16/16), RUN578 (19/19), RUN582 (34/34), RUN584 (21/21), doc hygiene and RUN576 (21/21) were independently rerun and passed. This is a static contract suite, not a production build. Node 22.16.0 is present while `.nvmrc` requires Node 24.15.0; `node_modules` is absent, so full Next.js build, TypeScript typecheck, ESLint and browser/device acceptance remain open.

No GitHub push, Vercel deployment, Supabase/database/provider mutation, secret rotation or scheduler activation occurred. RUN547 remains the only accepted baseline; RUN585 is review-only and production is NOT APPROVED.
