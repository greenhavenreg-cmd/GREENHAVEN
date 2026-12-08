# GreenHaven current source bundle — RUN635

Release: `0.338.247`  
Parent: `GREENHAVEN-0_338_246-RUN634-PHASE-C-PROJECT-RELATIONSHIPS-WORKFLOW-HISTORY-2026-12-07.zip`.

RUN635 extends Phase C Productivity Pro with private task discussion and progress updates. The new task-notes API requires authenticated identity and the Productivity Pro entitlement, applies durable fail-closed rate limits, bounds and sanitizes note content, verifies task ownership before every read/write, and keeps notes append-only. The task board now includes an Updates panel for each task. The notes table proposal enables RLS and revokes direct browser-role access; server API access remains owner-checked.

RUN634 first-class project/task relationships and idempotent manual workflow run history; RUN633 project portfolio, analytics and CSV export; RUN632 deadline calendar and saved manual workflow definitions; and RUN631 task CRUD remain included. Membership tiers remain separate from the Premium service entitlement. Pi authentication, wallet consent, Mainnet and payout execution authority were not modified.

RUN635 focused checks: 13/13; RUN634: 17/17; RUN633: 13/13; RUN632: 16/16; RUN631: 13/13; RUN630: 18/18; RUN629 Creator brand: 9/9; RUN629 Research collaboration: 18/18; RUN629 scheduled publishing: 24/24; release hygiene: 17/17. Changed TypeScript/TSX syntax checks: 2/2. Repository secret-pattern scan: 3,382 text files, zero potential secret values. Total focused checks reported: 175/175. Full `verify:static` has not been run end-to-end in this tranche; RUN634's prior full-suite attempt encountered a database RLS coverage failure for `gh_openmind_ai_usage_ledger`. Full typecheck, ESLint and Next.js production build remain outstanding because the available runtime is Node 22.16.0 while the project requires Node 24.15+ and dependencies are not installed.

The RUN631–RUN635 SQL files remain review proposals; RUN635 expects the earlier task table to exist. No Supabase migrations, GitHub push, Vercel deployment, payment or payout action was performed. Production remains NOT APPROVED.

See `docs/RUN635-PHASE-C-TASK-DISCUSSION-AND-PRIVATE-UPDATES-2026-12-07.md` for implementation and activation notes.
