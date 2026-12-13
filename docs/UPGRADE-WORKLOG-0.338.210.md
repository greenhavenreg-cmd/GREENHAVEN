# Upgrade worklog — 0.338.210 / RUN557

- Parent candidate: RUN556 (`0.338.209`).
- Trigger: user supplied a Vercel log showing `next build` passed optimized compilation but failed TypeScript validation at `enhanced-feed-screen.tsx:558` because the code treated a structured cursor object as a string.
- Fixed the feed pagination expression to validate `before` as a positive safe integer and `beforeId` as a non-empty string.
- Deepened Profile → My Communities input bounds and viewer identity handling while preserving the existing membership adapter.
- Hardened Community Board cursor validation and stopped non-advancing pagination loops.
- Memoized Board filtering/sorting, bounded search input, added accessible selected-state semantics and a distinct no-match state.
- Changed discussion publishing to await confirmation and preserve the draft after false/throw/offline outcomes.
- Corrected member-directory pagination to advance by raw server row count rather than the deduplicated display count.
- Added member-directory retry and truthful unavailable-versus-empty handling.
- Hardened announcement, event and resource submission with single-flight controls, bounded input, HTTPS link validation, accessible errors and draft retention.
- Added explicit loading/ready/unavailable Chat access status and retry while retaining the separate membership and Chat enrollment boundary.
- Added `check-run557-profile-community-production-hardening.mjs` and registered it in static verification and prebuild checks.
- Synchronized package, lockfile, app release identity, current build context, project truth, source-of-truth index, README and migration inventory.
- Focused source contract: 61/61; RUN554: 80/80; RUN555: 20/20; RUN556: 20/20; full `npm run verify:static` passed; project truth 11/11; release hygiene 17/17; Run #301 20/20; dependency-lock integrity and documentation hygiene passed; prebuild dry-run discovered 521/521 checks; TypeScript/TSX syntax transpilation: 4/4 files.
- Full supported-runtime typecheck/lint/Next production build and live acceptance remain outstanding because this workspace runs Node 22.16.0; the required Node.js 24.15.0 runtime is not installed here.
- RUN547 remains accepted; RUN557 is review-only; production NOT APPROVED. No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change.

## Coordinated implementation steps

1. Reopened and integrity-checked the RUN556 archive.
2. Reproduced the reported cursor contract mismatch from the feed context declaration and the exact failing call site.
3. Replaced the impossible string narrowing with structural validation of the canonical cursor object.
4. Audited Profile → My Communities input normalization, membership projection and identity changes.
5. Audited Board merging, cursor pagination, filtering, sorting, search and empty/no-match states.
6. Repaired discussion composer failure semantics so unconfirmed posts do not erase drafts.
7. Audited member directory durability, request cancellation, stale response fencing, deduplication and offset progression.
8. Added truthful retry and unavailable states to the member directory.
9. Audited announcement, event and resource composers for persistence outcomes, bounded input and safe external URLs.
10. Added explicit Chat access loading/error/retry behavior without conflating Community membership with Chat membership.
11. Added and ran the RUN557 static regression contract.
12. Updated release metadata and documentation while retaining RUN547 as the accepted baseline.
13. Ran syntax transpilation for the four edited TSX files and source-level checks; recorded unsupported-runtime limits without claiming a production build.

Verification is limited to source-only checks in this workspace. It does not establish a supported-runtime production build, browser/device accessibility certification, live Testnet behavior or production readiness.
