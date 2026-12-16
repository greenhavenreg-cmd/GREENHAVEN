# GreenHaven RUN709 — GitHub Testnet source reconciliation report

Date: 13 December 2026  
Repository: `greenhavenreg-cmd/GREENHAVEN`  
Target branch: `testnet`  
Observed branch baseline: `72ad3595dac99e036d519ab8a5a0ab49ceec766f`  
Package version in both archives: `0.338.282`

## Archive integrity and comparison

- Uploaded GitHub branch ZIP: `GREENHAVEN-testnet.zip`
- GitHub ZIP SHA-256: `e853be576fba977b5a41a355c5cf42294d957ef496db5934cd5482179f3edb99`
- Local candidate ZIP: `GREENHAVEN-0.338.282-RUN708-FINAL-VERIFICATION-2026-12-12-1.zip`
- Local candidate SHA-256: `3684c74807dfc2113f2e5461d08d8a4bef6ebc315bfc45e4767412c02cd30a25`
- GitHub archive contains 3707 files; local candidate contains 3718 files.
- Identical paths/content: 3688.
- Existing paths with different content: 19.
- Local-only paths: 11.
- GitHub-only paths: 0.

The local candidate is a superset by path: no GitHub ZIP path is missing locally. However, 19 shared files differ and 11 paths exist only in the local candidate. This is **not** a byte-for-byte synchronized source tree and should not be force-pushed or substituted wholesale without review.

## Changed shared paths (19)

- `MIGRATION-SOURCE-MANIFEST.csv` (GitHub 19638 bytes; local 19723 bytes)
- `RELEASE-SOURCE-MANIFEST.json` (GitHub 704029 bytes; local 706052 bytes)
- `SHA256SUMS.txt` (GitHub 433000 bytes; local 434193 bytes)
- `VERIFIED_MANIFEST.txt` (GitHub 29834 bytes; local 29951 bytes)
- `components/ghc/enhanced-feed-screen.tsx` (GitHub 86346 bytes; local 86441 bytes)
- `components/ghc/premium-community-hub.tsx` (GitHub 157362 bytes; local 157505 bytes)
- `config/migration-reconciliation-policy.json` (GitHub 1921 bytes; local 23225 bytes)
- `docs/MIGRATION_CHECKLIST.md` (GitHub 81101 bytes; local 81533 bytes)
- `docs/UPGRADE-WORKLOG-0.338.282.md` (GitHub 4972 bytes; local 4972 bytes)
- `docs/backend/SUPABASE-MIGRATION-AUTOMATION-AND-LIVE-RECONCILIATION-2026-12-12.md` (GitHub 12312 bytes; local 14240 bytes)
- `scripts/check-migration-source-manifest.mjs` (GitHub 6624 bytes; local 8635 bytes)
- `scripts/check-run696-plans1-4.mjs` (GitHub 6422 bytes; local 6659 bytes)
- `scripts/check-run700-plan1-4-reconciliation.mjs` (GitHub 8333 bytes; local 10341 bytes)
- `scripts/check-supabase-mainnet-release-gate.mjs` (GitHub 2608 bytes; local 2608 bytes)
- `scripts/generate-migration-inventory.mjs` (GitHub 98314 bytes; local 101090 bytes)
- `scripts/lib/supabase-migration-layout.mjs` (GitHub 3315 bytes; local 3315 bytes)
- `scripts/test-run700-migration-reconciler.mjs` (GitHub 4245 bytes; local 5701 bytes)
- `supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv` (GitHub 82141 bytes; local 82535 bytes)
- `supabase/TESTNET_APPLY_ORDER.md` (GitHub 32427 bytes; local 33465 bytes)

## Local-only paths (11)

- `RUN706-LOCAL-SOURCE-AND-LIVE-RECONCILIATION.md`
- `RUN707-LOCAL-ENGINEERING-REPAIR-2026-12-12.md`
- `RUN708-FINAL-VERIFICATION-2026-12-12.md`
- `app/api/community-statistics/route.ts`
- `components/ghc/community-membership-history.tsx`
- `components/ghc/platform-growth-card.tsx`
- `docs/GITHUB-TESTNET-SYNC-BASELINE-2026-12-12.md`
- `docs/RUN701-MEMBERSHIP-STATISTICS-AND-TESTNET-PAYOUT-AUDIT-2026-12-12.md`
- `docs/RUN703-TESTNET-FINISH-SAFELY-STATUS-2026-12-12.md`
- `scripts/check-run701-membership-statistics.mjs`
- `supabase/migrations/20261212190000_run701_platform_and_community_membership_statistics.sql`

## Verification executed on the local candidate

All checks below passed under Node `v22.16.0`:
- RUN700 Plans 1–4 reconciliation: 22/22.
- RUN700 migration reconciler regression: 16/16.
- RUN701 membership statistics: 10/10.
- Supabase migration layout: Testnet=279, Mainnet=1; structural check passed.
- Supabase migration layout regression: 5/5.
- Project truth: 11/11.

**Runtime limitation:** current available Node is 22.16.0, while the project pins Node 24.15.0. These targeted checks passed, but this does not replace full CI, typecheck, lint, or production build under the pinned runtime.

## Safety boundary and next action

- No GitHub branch/ref was changed; no commit or PR was created.
- No Supabase migration, Vercel setting, deployment, payout, wallet, or Mainnet operation was performed.
- The local-only migration and membership-statistics changes are source changes, not proof that database effects or generated remote migration history are equivalent.
- Keep the duplicate RUN406 history unresolved and keep Mainnet separate.
- Next safe step: review the generated source delta on a feature branch/PR, run CI with Node 24.15.0, and only then merge to `testnet`. Do not force-push the archive over the branch.
