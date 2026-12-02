# Upgrade worklog — 0.338.208 / RUN555

1. Continued from the uploaded RUN554 archive (`0.338.207`) and preserved the accepted RUN547 source-of-truth designation.
2. Audited the profile owner post-card data path and found that the timeline engagement event already supported `savedByMe`, but the initial and paginated response mappers did not preserve the field and the owner card did not receive it.
3. Preserved explicit `savedByMe` and legacy `saved_by_me` values in both timeline mappers only when the API supplies a boolean; no client-invented saved state is introduced.
4. Connected the resulting saved state to `OwnPostCard` while retaining existing explicit `isSaved` input and the canonical `EnhancedPostCard` mutation path.
5. Audited the Edit Profile bottom sheet and added dialog semantics, labelled title, initial focus, Tab/Shift+Tab containment, Escape handling, save-in-progress dismissal protection, close-button disabling and focus restoration.
6. Added a focused 20-control source-contract checker and registered it in static verification and prebuild checks.
7. Corrected the RUN554 checker label to accurately state its 80-control coverage.
8. Updated package, lockfile, app release identity, source-truth documentation and project truth to `0.338.208`; RUN547 remains the accepted baseline and RUN555 remains a review candidate.
9. Repaired a stale RUN483 source-contract assertion so its dependency list matches the current account-scoped listing effect (`profileSectionTab`, retry tick and `meId`).
10. Regenerated only the repository migration inventory manifest from the checked-in SQL sources after detecting a stale manifest; no database was contacted or changed.

## Verification and limitations

- RUN555 profile card/editor contract: 20/20.
- RUN554 profile readiness contract: 80/80.
- Phase 3 Profile: 16/16; Phase 4 Profile Identity Snapshot: 8/8; Phase 6 Profile Performance: 23/23; Phase 7 Premium Profile: 9/9; Phase 8 Profile & Matching: 14/14; Social Story/Profile Media UX: 13/13.
- Full `npm run verify:static`: passed, including RUN555 20/20 and RUN554 80/80. The prebuild dry-run discovered 519 checks; dry-run only.\n- Dependency-lock root version and package release versions synchronized.
- Full supported-runtime prebuild, dependency-backed typecheck/lint/Next production build, browser/device and live Testnet acceptance are not claimed; this is source-only verification scope. Workspace Node is 22.16.0; project requires Node 24.15.0 (`^24.15.0`).
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change.
- Production remains NOT APPROVED.
