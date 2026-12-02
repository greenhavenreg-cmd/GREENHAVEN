# Upgrade worklog — 0.338.206 / RUN553

RUN553 is a source-only second pass over the post composer and its Community-related creation flows. See `docs/RUN553-COMPOSER-COMMUNITY-SECOND-PASS-2026-12-02.md` for the 50-control audit matrix, changes and limitations.

1. Re-opened the exact RUN552 archive and traced the unified composer, upload handlers, draft store, post context method, poll composer, challenge composer and Community membership helpers.
2. Reproduced the invalid-video path that allocated the single upload controller before type, size and metadata validation.
3. Moved video validation ahead of controller allocation and added generation/identity checks after asynchronous metadata inspection.
4. Corrected composer close and external-close lifecycle behavior so cancelled uploads cannot leave stale progress or be interrupted during publish.
5. Preserved failed-attachment recovery entries until durable photo, video or document retry succeeds.
6. Verified draft writes by reading account-scoped records back before updating saved indicators; added stale-draft cleanup after the user empties a populated composer.
7. Restricted Community Board choices to confirmed Community members, kept Community Chat participation separate, and blocked stale restored destinations without silently redirecting to Personal Feed.
8. Closed the canonical `createPost` local-only offline queue path so an offline operation cannot be returned as a successful published post without a durable server-backed outbox.
9. Required explicit durable poll creation confirmation before feed distribution and retained honest split-failure handling; preserved server-first challenge creation and cancellation on failed feed distribution.
10. Added RUN553 focused checks to both static verification and prebuild, synchronized package/lock/release/docs/manifest metadata, and reran the relevant Community, media, poll, challenge and release hygiene contracts.

Full static verification: `npm run verify:static` passed 63/63 gates. Focused source contracts: RUN553 55/55; RUN552 27/27; RUN550 18/18; RUN549 12/12; RUN547 52/52; RUN546 40/40; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN542 14/14. TypeScript syntax transpilation passed for the three changed TSX/context files. These are source-only verification scope checks, not browser/device end-to-end tests.

Prebuild dry-run discovered 517 checks. Full prebuild execution is blocked because the workspace runtime is Node 22.16.0 while the project requires Node.js 24.15.0 (`^24.15.0`). Dependency-backed typecheck/lint/Next.js build and live Testnet/two-account/device acceptance remain outstanding. No database migration, Supabase mutation, Git push, Vercel deployment or secret change was performed. RUN547 remains the accepted baseline; RUN553 is a review candidate.
