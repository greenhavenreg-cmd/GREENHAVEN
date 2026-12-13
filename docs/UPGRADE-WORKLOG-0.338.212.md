# Upgrade worklog — 0.338.212 RUN559

1. Established RUN558 (`0.338.211`) as the immediate working parent while retaining RUN547 (`0.338.200`) as the user-accepted source baseline.
2. Audited the complete Membership screen and its status, activity, plan discovery, comparison, duration, purchase, recovery, FAQ, empty and offline states.
3. Isolated optional local membership-cache synchronization so a local cache exception cannot invalidate an authoritative server status response.
4. Required a non-degraded follow-up status read to confirm the recovered paid tier before recovery success notifications or celebrations are emitted.
5. Derived recovery payment messaging from the confirmed entitlement source instead of labelling every recovered payment as Pi.
6. Bounded and validated lifecycle event identifiers, dates and source labels; preserved independent request cancellation and account-switch reset.
7. Improved activity empty-state navigation, bounded plan search, accessible result counts, clear/reset actions, plan tabs/panels, benefit expansion and FAQ disclosure relationships.
8. Added `scripts/check-next-project-root.mjs` and aligned `vercel-build` with `vercel.json` so the build entrypoint validates the project root, prepares the cache and invokes the ordinary `npm run build` lifecycle.
9. Added the RUN559 80-control source contract and registered it in `verify:static` and `prebuild:checks`; synchronized package, lockfile, release identity, source manifest and current candidate documents.
10. Preserved the no-migration/no-remote-mutation boundary: no SQL migration was added or applied, and no Git push, Vercel deployment, Supabase mutation or secret change was performed.

## Verification limits

This worklog records a source-only verification scope, not production acceptance. The workspace currently runs Node 22.16.0; the project requires Node.js 24.15.0 (`^24.15.0`). Dependency-backed typecheck, lint, the full Next.js production build, live Pi Testnet, two-account and device acceptance remain outstanding. RUN547 remains the accepted source of truth; RUN559 is a review candidate and production remains **NOT APPROVED**.
