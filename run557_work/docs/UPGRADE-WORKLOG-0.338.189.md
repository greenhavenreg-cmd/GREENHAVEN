# RUN536 upgrade worklog — 0.338.189

**Date:** 30 November 2026  
**Baseline:** RUN535 / 0.338.188 candidate  
**Scope:** Repair the production TypeScript failure in the post-action curation contribution handler.

## Root cause

Vercel completed all 502 prebuild checks and compiled the Next.js production bundle, then failed during TypeScript validation. `PostActionBar.vote()` referenced `up`, but that identifier was declared inside the separate `voteBtn()` renderer and was not in scope. This caused `TS2304: Cannot find name 'up'` at the contribution callback.

## Changes

- Changed the contribution-direction check to derive from the handler's own `c` argument (`c === "upvote"`).
- Preserved explicit user consent: contribution is still only requested when the selected action is an upvote and `contributeGhc` is true.
- Added a regression assertion to the existing RUN534 curation contract to prevent reintroducing the out-of-scope identifier.
- Removed five unused `@next/next/no-img-element` suppression comments from `success-moment.tsx`; the Vercel log reported these as non-fatal lint warnings.
- Bumped package and lockfile version to `0.338.189`.

## Verification

- RUN534 curation reward-consent and dismissal contract: **13/13 passed**.
- Full dependency-backed TypeScript and Next.js production build: not run in this workspace because `node_modules` is absent. Vercel's supplied log confirms the preceding 502/502 prebuild checks and Next.js compilation succeeded, and pinpoints the single TypeScript error repaired here.
- No financial, ledger, wallet, database, migration, authentication or provider behavior was changed beyond correctly selecting the existing explicit-consent boolean for upvotes.

## Deployment status

Source repair only. No GitHub push, Vercel deployment, Supabase mutation or migration application was performed. RUN536 is a review candidate derived from RUN535, not a replacement for the user's designated source of truth unless explicitly accepted.

## Coordinated implementation steps

1. Opened the exact RUN535 Vercel-repair archive supplied as the current project candidate.
2. Read the failing `PostActionBar` vote handler and identified the unresolved `up` identifier.
3. Traced `up` to its declaration inside the separate `voteBtn` renderer, confirming the lexical-scope error.
4. Replaced the invalid reference with a direction check derived from the `vote()` handler's `c` argument.
5. Preserved the existing `contributeGhc` consent boolean and ensured only upvotes can forward a true contribution request.
6. Extended the existing RUN534 regression contract to assert the correct direction check and reject the former invalid expression.
7. Removed five unused Next image-rule ESLint suppressions reported by Vercel.
8. Synchronized package, lockfile, in-app release identity, README, project truth, current build context, source-of-truth and verified manifest to 0.338.189.
9. Added the RUN536 versioned worklog and release candidate record without changing migration sources or database state.
10. Re-ran the curation contract and the repository static verification suite; corrected release metadata issues exposed by the version bump.

## Source-only verification scope

This is source-only verification scope. The curation contract and static scripts validate the relevant source invariants, but they do not replace a dependency-backed TypeScript check or Next.js production build. The project requires Node.js 24.15.0; the Vercel log supplied by the user reports Node.js 24.22.3 and confirms the prior 502/502 prebuild checks and Next.js compile passed before the repaired TypeScript error. This workspace has no `node_modules`, so the repaired production build must be confirmed by the next Vercel run.
