# Upgrade worklog — 0.338.211 / RUN558

- Parent archive: RUN557 `GREENHAVEN-0.338.210-RUN557-PROFILE-COMMUNITY-PRODUCTION-HARDENING-2026-12-02.zip`.
- Scope: Rewards Centre and post-reward analytics deep audit, plus repair of the Community declaration-order TypeScript error supplied in the Vercel log.

## Coordinated implementation steps

1. Reproduced the declaration-order cause in `premium-community-hub.tsx` and moved the viewer identity read before its memo consumer.
2. Kept the Community identity and Chat authorization semantics unchanged.
3. Added a bounded, control-character-safe Rewards history cursor parser.
4. Added account/filter-scoped cursor-cycle detection and non-advancing page termination.
5. Normalized server reward rows, validating IDs, positive amounts, timestamps, status and owner identity.
6. Deduplicated history rows across pages and sorted the merged ledger newest first.
7. Normalized achievement payloads, requiring durable server confirmation, valid timestamps and unique bounded IDs.
8. Added explicit achievement loading, failure and genuine-empty states.
9. Improved Rewards tab semantics and keyboard focus movement, and added a truthful empty mission state.
10. Required durable post-reward analytics for the exact post ID and validated reward allocation values against the reported total.
11. Added RUN558 focused regression coverage for Rewards overview, opportunities, challenges, history, achievements, post-reward analytics and daily claims.
12. Updated release identity, source-truth documentation and generated migration inventory without applying migrations.

## Verification

- Focused RUN558 Rewards deep-hardening contract: **72/72**.
- RUN557 Community/profile contract: **61/61**.
- RUN556 Profile Community/Dashboard contract: **20/20**.
- RUN555 profile card/editor contract: **20/20**.
- RUN554 profile readiness contract: **80/80**.
- Release hygiene: **17/17**.
- Project truth: **11/11**.
- Dependency-lock integrity and documentation hygiene: passed.
- `npm run verify:static`: passed.
- Prebuild dry-run: 522 checks discovered; dry-run only.
- TypeScript transpilation: zero syntax diagnostics across the three modified TSX components. This does not constitute a semantic typecheck.
- Documentation hygiene, release hygiene 17/17, project truth 11/11, Run #301 20/20, Priority 3 Rewards 24/24, RUN483 list-failure truth 14/14 and dependency-lock integrity passed.
- `npm run prebuild` was attempted but stopped before checks because the environment uses Node 22.16.0 while the project requires Node 24.15.0. No dependency-backed production build, semantic typecheck or lint is claimed.

## Runtime and release boundary

The available runtime is Node 22.16.0; the project requires Node 24.15.0 (`^24.15.0`). A dependency-backed Next.js production build, full TypeScript typecheck and lint must run under that supported runtime. No Supabase migration was applied, no remote data was mutated, no Git push was made, and no Vercel deployment was performed. RUN547 remains the accepted user-designated source of truth; RUN558 is a review candidate only; production remains **NOT APPROVED**.
