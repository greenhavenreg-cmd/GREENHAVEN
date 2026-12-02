# GreenHaven GH-CONNECT — RUN550 Composer & Community Hardening

**Package:** `gh-connect@0.338.203`  
**Current source version:** `0.338.203`  
**Review candidate:** RUN550  
**Accepted source archive:** user-supplied RUN547 (`0.338.200`)  
**Working parent:** RUN549 (`0.338.202`)

RUN550 repairs the Pass 40 canonical-navigation documentation mismatch and hardens the unified post composer, community publishing targets, attachment controls, polls, events, resources and guidelines. Existing server-side membership checks, durable media requirements, account-scoped drafts, Community/Chat separation and financial/security boundaries remain intact.

Focused checks: Pass 40 12/12; RUN550 composer/Community 18/18; RUN549 12/12; RUN548 8/8; RUN547 52/52; RUN542 14/14; RUN543 26/26; RUN544 37/37. The full 515-check prebuild suite has not been executed end-to-end in this workspace.

The workspace uses Node 22.16.0; the project requires Node `^24.15.0`. Dependency-backed typecheck, lint and Next.js production build remain outstanding.

Production status: **NOT APPROVED**.

Architecture remains authenticated user → server authorization → domain API/RPC → Supabase → RLS + constraints → durable state → UI. No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.

See `docs/RUN550-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md`, `docs/UPGRADE-WORKLOG-0.338.203.md` and `docs/SOURCE_OF_TRUTH.md`.
