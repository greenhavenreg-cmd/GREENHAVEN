# GreenHaven GH-CONNECT — RUN549 Home, Feed & Community Hardening

**Package:** `gh-connect@0.338.202`  
**Current source version:** `0.338.202`  
**Review candidate:** RUN549  
**Accepted source archive:** user-supplied RUN547 (`0.338.200`)  
**Working parent:** RUN548 (`0.338.201`)

RUN549 fixes the reported Community pending-join-request type error and strengthens Home/Feed pagination, search bounds, merged-post deduplication, cursor validation and retry feedback. Community's eight-area, 80-control cumulative audit and existing privacy/governance safeguards are retained.

Focused checks: RUN549 12/12; RUN548 8/8; RUN547 52/52; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN542 14/14. Full `npm run verify:static` was attempted but exceeded the local execution time limit before its final summary; a complete green run is not claimed. Focused subsystem and release checks passed as listed in the worklog.

The workspace uses Node 22.16.0; the project requires Node `^24.15.0`. Dependency-backed typecheck, lint and Next.js production build remain outstanding.

Production status: **NOT APPROVED**.

Architecture remains authenticated user → server authorization → domain API/RPC → Supabase → RLS + constraints → durable state → UI. No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed. Production remains **NOT APPROVED**.

See `docs/UPGRADE-WORKLOG-0.338.202.md`, `docs/CURRENT_BUILD_CONTEXT.md` and `docs/SOURCE_OF_TRUTH.md`.
