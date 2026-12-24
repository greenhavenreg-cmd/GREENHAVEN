# GreenHaven dual-environment source reconciliation

**Bundle date:** 17 December 2026  
**Project version preserved:** `0.338.285`  
**Source inputs:** the current GitHub-ready dual-environment project archive and the supplied dual database migration package.

## Canonical deployment inventory

The current Supabase deployment layout now has an exact source manifest across both environment directories:

- `supabase/migrations/`: 288 Testnet SQL files.
- `supabase/migrations-mainnet/`: 11 isolated Mainnet-only SQL files.
- Combined canonical SQL inventory: 299 files.
- Root `MIGRATION-SOURCE-MANIFEST.csv`, `VERIFIED_MANIFEST.txt`, `docs/MIGRATION_CHECKLIST.md` and `supabase/TESTNET_APPLY_ORDER.md` were regenerated from the current source layout.
- The migration classification generator and Mainnet release-gate assertions now recognize all 11 Mainnet-only migrations and all 12 Testnet-only migrations.

## Complete archival tracks

- Testnet: 288 files = 276 shared + 12 Testnet-only.
- Mainnet: 287 files = 276 shared + 11 Mainnet-only.
- All 276 shared files were verified byte-identical between the two tracks.
- Both per-environment manifests and SHA-256 inventories exactly match their respective directory contents.
- The Mainnet review overlay contains exactly 287 candidate files. All 12 Testnet-only files are excluded from that overlay.
- The 8 Mainnet-only migrations missing from the older review overlay were added using the exact applied-source records in the supplied 16 December migration reconciliation snapshot. They are marked `APPLIED_MAINNET_EXACT_SOURCE` and must not be replayed.

## Dated live-history snapshot — 16 December 2026

The supplied migration inventory records:
- Testnet: 279 applied history entries.
- Mainnet: 137 applied history entries.
- Mainnet exact source mappings: 10.
- Mainnet unmatched history rows: 127.
- Seven additional normalized-SQL candidates remain distinct from exact SHA-256 source matches; 120 rows remain unresolved after that candidate review.
- RUN679 remains source-missing and non-replayable.
- RUN684 remains held for disposable PostgreSQL 17 rehearsal and explicit owner approval.

These are dated source observations, not a fresh query of the connected Supabase projects. Refresh live histories and schemas before any deployment decision.

## Static verification performed

| Check | Result |
|---|---:|
| Migration source manifest | PASS — 299/299 |
| Project truth | PASS — 11/11 |
| RUN684 Mainnet boundary and product checks | PASS — 28/28 |
| Mainnet migration release gate | PASS |

The archive ZIP was integrity-tested. Each per-environment manifest and SHA-256 row was checked against the actual SQL file bytes. The 276 shared SQL files were compared byte-for-byte.

## Not performed / release limitations

- No Supabase migrations were applied.
- No remote migration history was repaired, deleted or marked applied.
- No GitHub push or Vercel deployment was made.
- No production release approval was granted.
- Full typecheck, lint and production build were not run: the available runtime is Node `22.16.0`, while the project requires Node `^24.15.0`; dependencies are also not installed in this workspace runtime.
- Disposable PostgreSQL 17 replay, schema-difference classification, Pi Browser/device acceptance and full live Testnet/Mainnet acceptance remain separate release gates.

**Important:** This is a consolidated source and reconciliation bundle. It is not permission to run `supabase db push`, replay archived migrations, promote Mainnet or enable live financial execution.


## Current source-tree refresh — 24 December 2026

A fresh read-only inspection of the current `main` source tree found:

- `supabase/migrations/`: 288 SQL source files (276 shared + 12 Testnet-only).
- `supabase/migrations-mainnet/`: 12 SQL source files classified Mainnet-only.
- Combined source inventory: 300 SQL files.
- Mainnet release projection: 288 candidates (276 shared + 12 Mainnet-only), excluding all 12 Testnet-only migrations.
- The current `config/migration-reconciliation-policy.json` declares 12 Mainnet-only and 12 Testnet-only files; `VERIFIED_MANIFEST.txt` reports 288 canonical, 12 Mainnet-only and 300 combined.

The 11/287/299 counts in the 17 December bundle section above are retained as historical snapshot values, not current counts. The 16 December remote migration-history figures remain dated evidence and have not been refreshed against either live Supabase project. This source-tree refresh does not prove live migration application state and does not authorize applying or repairing any migration.
