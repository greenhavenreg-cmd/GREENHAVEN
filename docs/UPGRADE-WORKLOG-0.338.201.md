# RUN548 — Discovery and Community build-integrity repair

**Date:** 1 December 2026  
**Package:** `gh-connect@0.338.201`  
**Authoritative input:** user-supplied `GREENHAVEN-0.338.200-RUN547-DISCOVERY-COMMUNITY-SECOND-PASS-2026-12-01-1.zip`

RUN548 is a review candidate derived from the user's latest authoritative RUN547 archive. This worklog records source-only verification scope. It does not replace RUN547 until the user accepts this candidate. Preserve the existing authenticated-user → server authorization → domain API/RPC → Supabase → RLS/constraints → durable state → UI architecture.

## Deployment failure repaired

The supplied Vercel build passed all 512 prebuild checks and Next.js compilation, then failed TypeScript validation in `contexts/ghc-context.tsx` around the successful Community join state update. The inferred `groupRoles` object widened the new `member` value to `string`, which was incompatible with `Conversation.groupRoles` (`owner | admin | moderator | member`). The update now explicitly uses `NonNullable<Conversation["groupRoles"]>`, retaining the canonical role union rather than widening or weakening the domain type.

## React Hook warnings addressed

1. `communities-screen.tsx`: poll loading now derives selected Community ID and membership as scalar values before the effect. The effect depends on those values, account identity and the loader, instead of closing over the entire `selected` object.
2. `community-features-ui.tsx`: the externally confirmed vote is normalized to a scalar `confirmedVotedOption`; the effect no longer has a complex dependency expression and synchronizes against that scalar.
3. `discovery-grid-screen.tsx`: the account-reset effect now includes `ghc.profile`, because it reads the profile to restore connection intents. This prevents stale profile-derived preference state.

## Coordinated implementation steps

1. Reproduced the exact `Conversation.groupRoles` type error from the deployment output against the supplied RUN547 source.
2. Traced the state updater to the canonical `Conversation` type in `lib/ghc-types.ts`.
3. Narrowed the new membership role using the existing four-value role union instead of weakening the domain contract.
4. Kept the server RPC as the authority for whether a join is active or pending.
5. Derived selected Community identity as a scalar before starting poll loading.
6. Derived the selected membership decision before the poll effect, avoiding a stale whole-object closure.
7. Normalized the confirmed poll vote to a scalar dependency and removed the complex dependency expression.
8. Split Discovery account cleanup from profile-preference hydration so profile refreshes do not clear optimistic follow state.
9. Added a focused source regression contract and registered it in static and prebuild checks.
10. Updated package, lockfile, release identity, source manifest and release documentation while preserving the user-designated RUN547 baseline.

## Focused regression gate

`scripts/check-run548-discovery-community-build-repair.mjs` checks the typed role contract and the three effect dependency corrections. Result: **8/8**.

## Existing Discovery and Community scope retained

RUN547's cumulative Discovery audit and Community matrix (eight areas × ten production controls) remain in the source unchanged. RUN548 does not claim another 80 completed feature upgrades merely by renaming existing controls. It preserves the privacy, membership, Chat separation, durable poll, events/resources, member governance, pagination and stale-response protections from RUN547.

## Verification boundaries

- Focused RUN548 source contract: **8/8 passed**.
- Full `npm run verify:static`, dependency-backed TypeScript, ESLint and `next build` must be rerun against this candidate before deployment approval.
- The previous Vercel build's 512 prebuild checks and successful webpack compilation belong to the prior RUN547 source; they are not represented as a RUN548 build result.
- Workspace Node is 22.16.0; the project requires Node 24.15.0 or newer within Node 24.
- No database migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.

**Production remains NOT APPROVED** pending supported-runtime build, Testnet, two-account and device acceptance.
