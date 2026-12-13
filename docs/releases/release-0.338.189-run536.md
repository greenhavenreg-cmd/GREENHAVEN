# Release candidate 0.338.189 — RUN536

**Date:** 30 November 2026  
**Status:** Source candidate only; production remains NOT APPROVED.  
**Baseline:** RUN535 / 0.338.188, ultimately derived from the user-designated RUN529 archive.

## Scope

Fixes the Vercel TypeScript failure in `components/ghc/post-action-bar.tsx`. The curation vote handler referenced `up`, a variable scoped inside the separate `voteBtn` renderer. It now derives the direction from the handler argument (`c === "upvote"`) before forwarding the existing explicit `contributeGhc` consent boolean. Removes five unused ESLint suppressions in `success-moment.tsx` that appeared as warnings in the supplied Vercel log.

## Verification

- RUN534 curation consent/dismissal regression: 13/13.
- Prebuild check manifest dry-run: 502/502 discovered.
- The supplied Vercel log confirms the preceding 502/502 prebuild checks and Next.js compilation passed; it failed only at the TypeScript scope error repaired here.
- Full local TypeScript and Next.js production build not run because dependencies are absent in this workspace.

No financial policy, GHC ledger, database schema, migration, auth, provider configuration, GitHub push or Vercel deployment changed.
