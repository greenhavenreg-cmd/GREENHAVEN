> **Superseded UI status (2026-12-11):** RUN677 now adds the next user-facing presentation layer on top of this RUN676 reconciliation. The RUN676 reconciliation facts below remain the baseline record; for the current UI delta and its checks, see `RUN677-USER-EXPERIENCE-ELITE-UPGRADE-2026-12-11.md`.

# RUN676 — Mainnet source archive and GitHub reconciliation

**Package version:** `0.338.269` (unchanged; existing release contracts pin this version)  
**Source:** uploaded `GREENHAVEN-0.338.269-RUN675-PREMIUM-SYSTEM-V3-2026-12-11` archive plus GitHub Mainnet auth-control-plane branch `fix/mainnet-auth-completion-2026-12-11`  
**Target:** Mainnet only — Supabase `zvxymzwahfafeuyxvpzz`, Vercel project `greenhaven`, GitHub repository `greenhavenreg-cmd/GREENHAVEN`  
**Decision:** Source reconciliation candidate; no production promotion or live-money approval.

## Findings

1. The uploaded archive contains RUN673–RUN675 experience work, including Premium System V3, but its canonical migration directory contained 274 SQL files and omitted the two Mainnet auth-control-plane migrations already present in GitHub and applied to Mainnet.
2. GitHub `main` is at `bef589ae6aa2503e797556c48b3e3cce90d073f4`. The Mainnet auth branch `fix/mainnet-auth-completion-2026-12-11` is 22 commits ahead and zero behind `main`.
3. The latest Vercel Production build for `main` failed at prebuild check 133/628. `check-project-truth.mjs` reported generated migration inventory drift: the repository had 275 SQL files while the generated migration inventory described 274. The checklist, verified manifest, source manifest and Testnet apply-order document were all stale relative to the canonical SQL directory.
4. The Mainnet auth branch adds the schema-alignment migration and updates the canonical migration inventory to 276 files. The current Mainnet database already records both auth-control-plane migrations; they must never be replayed.
5. The RUN675 UI files are not present on GitHub `main`; the attached archive and GitHub are not yet byte-for-byte synchronized. The branch check currently visible is `Vercel – greenhaven-testnet` success; it is not a Mainnet Production build or Pi Browser acceptance.

## Live Mainnet checks — read-only

- Supabase migration history: 126 rows; latest `20261211164113`.
- Public schema: 104 base tables; 104 with RLS enabled; zero without RLS.
- Auth control-plane tables: both present.
- Auth control-plane RPCs: service_role EXECUTE only; `search_path=pg_catalog, public`.
- Security advisor: three informational RLS-enabled/no-policy findings on server-only tables; direct client SELECT/INSERT is denied on both auth control-plane tables.
- Storage: zero buckets; private `gh-media` is not provisioned.
- Vercel Production project: Node `24.x`; latest `main` deployment `ERROR`; previous READY Production deployment predates the current Mainnet auth-control-plane commit.
- Production selectors: Mainnet identity confirmed; all observed financial execution switches remain fail-closed.

## Source changes made in this local candidate

- Added `20261211030857_gh_auth_control_plane_durable.sql` and `20261211164113_gh_auth_control_plane_schema_alignment.sql` from the Mainnet auth branch for source completeness.
- Updated the route-policy source and Phase 4 authentication contract to match the newer Mainnet auth branch.
- Classified both Mainnet auth migrations as `REVIEW_REQUIRED` with explicit Mainnet-applied/no-replay notes.
- Regenerated `docs/MIGRATION_CHECKLIST.md`, `VERIFIED_MANIFEST.txt`, `MIGRATION-SOURCE-MANIFEST.csv` and `supabase/TESTNET_APPLY_ORDER.md` from the 276-file canonical migration directory.
- Created `supabase/MAINNET-MIGRATION-REVIEW-RUN676-2026-12-11.csv` with all 276 source migrations and explicitly marked both applied auth-control-plane migrations `APPLIED_MAINNET_DO_NOT_REPLAY`; updated the Mainnet profile guard to enforce the 276-row overlay.
- Preserved RUN673–RUN675 experience changes; package version remains `0.338.269`.

## Validation completed

- RUN673 five-section experience polish: 12/12 passed.
- RUN674 product experience v2: 14/14 passed.
- RUN675 Premium System V3: 17/17 passed.
- RUN676 Mainnet profile and migration overlay guard: 11/11 passed; both already-applied Mainnet auth migrations are explicitly marked no-replay.
- Project truth: 11/11 passed; migration source manifest: 276/276; clean migration identifiers: 276/276.
- Release hygiene: 17/17 passed; public-route boundary: 17/17; Pi-only route policy: 12/12.
- Payout execution defaults: 7/7 passed; SECURITY DEFINER source audit: 613 declarations passed; secret-pattern scan: 3,554 text files scanned with zero potential secret values.
- Project truth: 11/11 passed after inventory regeneration.
- Phase 4 identity/authentication: 17/17 passed.
- Full Node 24.15.x prebuild, full TypeScript typecheck, lint, dependency audit, Next.js Production build and real Pi Browser acceptance are not certified in this local environment (Node `22.16.0`; dependencies not installed).

## Explicitly not performed

No Supabase migration, data change, storage bucket, storage policy, Vercel environment change, Vercel deployment, GitHub push/branch movement/PR merge, Pi payment, wallet transfer, payout, settlement or backfill.

**Release status:** Source reconciliation only. Mainnet remains not approved for live money movement.
