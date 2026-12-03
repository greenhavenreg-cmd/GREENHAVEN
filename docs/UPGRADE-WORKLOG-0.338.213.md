# Upgrade worklog — 0.338.213 RUN560

1. Reproduced the exact Rewards achievement type-contract issue from the supplied Vercel log by inspecting the RUN559 source: the normalized row omitted required `AchievementDefinition` fields.
2. Replaced fabricated achievement labels/descriptions with a strict lookup in `ACHIEVEMENT_CATALOG`; unknown server IDs are ignored, and valid rows retain canonical icon, rarity and criterion metadata plus the validated unlock time.
3. Added `checkMembershipEntitlementAccess` to resolve feature-level privileges from the durable server membership record and shared pure `MEMBERSHIP_TIER_ENTITLEMENTS` catalogue. Inactive/expired entitlements are denied; explicit perpetual compensation is narrowly supported; store outages fail closed with 503.
4. Consolidated the complete VIP/VVIP entitlement key map into `lib/membership-entitlement-catalog.ts`, a pure shared module used by the browser membership domain and server authorization helper. The catalogue is runtime-frozen.
5. Integrated the feature-level check into optional premium messaging for `business_page_tools`, requiring the VVIP `creator_business_tools` entitlement before any GHC spend. Basic messaging remains free.
6. Added a release-state entry for every privilege. VIP/VVIP profile badges are marked available, creator/business tools limited, and the other currently unimplemented privilege consumers not enabled. Plan cards, comparisons, confirmation and success details disclose this state; unreleased destinations are not clickable.
7. Added explicit rollout acknowledgement to the purchase review. Payment controls remain disabled until the member acknowledges that only “Available now” benefits are currently usable; the purchase handler repeats the guard.
8. Added a 120-control RUN560 regression contract: ten controls each across status, activity, plans, comparison, purchase, recovery, empty/loading/offline/accessibility states, build/release integrity, feature privileges, Rewards type repair, entitlement rollout truth and numeric plan-limit rollout truth.
9. Added a runtime test for 30 invariants across tier inheritance, duplicate keys, catalogue immutability and rollout-state coverage.
10. Updated the RUN558 achievement regression check, cumulative RUN556/RUN557/RUN559 version expectations, package/lock/release identity, migration inventory version, and candidate documentation. RUN547 remains the accepted baseline.

## Verification and limits

The RUN560 focused checker passed 120/120; the shared entitlement catalogue runtime test passed 30 invariants; full `npm run verify:static` passed; the prebuild dry-run discovered 525 checks; compatibility, project-truth, release-hygiene, documentation-hygiene, lock-integrity and migration-inventory checks passed. The reported Vercel failure is a dependency-backed semantic TypeScript error; the workspace has no `node_modules` and runs Node 22.16.0 while the project requires Node `^24.15.0`. Consequently, this increment does not claim a supported-runtime `next build`, full semantic typecheck, lint, live Testnet acceptance or deployment success. Re-run the Vercel build on this candidate to verify the reported TypeScript error is resolved.

No SQL migrations, Supabase state, Git remote, Vercel deployment or secrets were changed. RUN560 is a review candidate, RUN547 remains accepted, and production remains **NOT APPROVED**.

7. Preserved the RUN547 accepted source-of-truth boundary and kept RUN560 as a review candidate.
8. Preserved Pi and GHC as separate payment rails and kept all membership activation server-authoritative.
9. Added the RUN560 regression checker to both static verification and prebuild check sequences.
10. Completed a source-only verification scope; Node.js 24.15.0 is required for the dependency-backed production build, typecheck and lint gates.
