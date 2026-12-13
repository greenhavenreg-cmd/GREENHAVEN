# RUN560 — Membership entitlement hardening and Rewards build regression repair

**Package:** `gh-connect@0.338.213`  
**Parent candidate:** RUN559 (`0.338.212`)  
**Accepted baseline:** RUN547 (`0.338.200`) — unchanged  
**Release status:** NOT APPROVED

## Triggering deployment evidence

The supplied Vercel log confirms that all 523 prebuild checks completed and Next.js 15.5.26 compiled the production bundle. Type checking then failed at `components/ghc/rewards-centre-screen.tsx:160`: the achievement normalizer returned `{ id, title, description, unlockedAt }`, but `UnlockedAchievementRow` extends `AchievementDefinition` and therefore also requires `icon`, `rarity` and `criterion`.

RUN560 fixes the mismatch at the data boundary. Server achievement IDs are resolved against `ACHIEVEMENT_CATALOG`; unknown IDs are discarded, and valid rows spread the complete canonical definition with the validated unlock timestamp. No placeholder achievement metadata is fabricated and no type is weakened.

## Membership privilege audit and implementation

RUN560 adds feature-level server authorization alongside the existing tier-level helper and consolidates all VIP/VVIP privilege keys into a pure shared catalogue consumed by both browser presentation and server authorization:

- `checkMembershipEntitlementAccess` reads the canonical durable membership record for the authenticated account.
- It checks the requested privilege against the shared pure `MEMBERSHIP_TIER_ENTITLEMENTS` catalogue used by the browser plan domain rather than trusting browser cache or client-supplied tier claims.
- Inactive/expired paid memberships are denied; explicitly perpetual compensation is accepted only with the compensation source/period markers.
- Store failure returns 503; missing privilege returns 403 at the route boundary.
- The premium business-page messaging utility now requires the VVIP `creator_business_tools` entitlement before any GHC debit. The denial response explicitly states that no GHC was charged.
- Basic messaging remains free and unaffected.
- Every catalogue benefit now has an explicit rollout state: profile VIP/VVIP badges are available now, creator/business tools are a limited integration, and other catalogue privileges are not enabled in the current release evidence. Numeric plan benefits (media limits, daily boosts, GHC earning multiplier and platform-fee discount) are separately marked not enabled because their consuming enforcement paths are not present in the current source audit.
- Plan cards, comparison values, purchase confirmation and success details disclose those states. Unreleased benefits no longer deep-link into unfinished destinations. Purchase methods remain disabled until the member explicitly acknowledges the benefit rollout disclosure.

The helper is reusable for other membership-gated endpoints. RUN560 does not pretend every catalog entitlement is already wired to a released feature; unsupported boost/utility effects remain fail-closed and must be integrated with their durable effect records before charging.

## Verification matrix — 120 controls

Ten controls each across twelve areas:

1. Status authority and account identity
2. Membership activity and lifecycle history
3. Plan catalogue, search and empty states
4. Comparison, term selection and pricing transparency
5. Purchase review, method isolation and entitlement safety
6. Recovery, duplicate-payment prevention and truthful success
7. Loading, offline and accessible interaction states
8. Vercel root detection, package integrity and release boundary
9. Feature-level privileges and server authorization
10. Rewards compile regression and achievement-domain contract
11. Benefit rollout truth and member-facing purchase disclosure
12. Numeric plan-limit rollout truth

The 120-control checker is a source contract, not a substitute for runtime acceptance. Existing RUN559 membership controls and RUN558 Rewards controls remain included.

## Verification boundary

The RUN560 source contract 120/120, the shared entitlement catalogue runtime test (30 invariants), focused RUN558/559 compatibility contracts, full `npm run verify:static`, a 525-check prebuild dry-run, documentation hygiene, release hygiene, lock integrity and project truth are run and recorded in the accompanying worklog. This workspace has Node 22.16.0 while the project requires `^24.15.0`; therefore a dependency-backed Next.js production build/typecheck/lint under the supported runtime is not claimed. The user's Vercel build reached type checking; RUN560 addresses the reported type contract, but a new deployment must verify it.

No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change was performed. RUN547 remains the accepted source of truth; RUN560 is a review candidate only. Production remains **NOT APPROVED**.
