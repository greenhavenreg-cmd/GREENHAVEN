> Latest generated review candidate: `gh-connect@0.338.200` / RUN547 (1 December 2026), derived from the user-supplied RUN546 archive. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

# GreenHaven GH-CONNECT — RUN547 Discovery & Community Second Pass

**Package candidate:** `gh-connect@0.338.200`  
**Candidate:** RUN547 — Discovery & Community Second-Pass Production Hardening  
**Parent candidate:** RUN546 (`0.338.199`)  
**Current source version:** `0.338.200`

RUN547 closes additional Discovery privacy/data-integrity gaps and strengthens Community directory, membership, detail, Board, Chat, polls, events/resources and member/governance lifecycle controls. The cumulative Community matrix covers eight areas × ten controls (80 total). It also restores the missing credential-free `.env.example` required by the existing build gates.

Verification: RUN547 52/52; RUN546 40/40; RUN542 14/14; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN468 passed; RUN449 6/6; RUN541 18/18; RUN451 5/5; RUN314 15/15. TypeScript syntax transpilation passed for eight changed TS/TSX files. Full static verification was re-run after synchronizing release pointers; see `docs/UPGRADE-WORKLOG-0.338.200.md` for the exact result. Workspace Node 22.16.0 does not satisfy the project requirement `^24.15.0`; dependency-backed typecheck, lint and Next.js production build remain outstanding.

**Architecture remains:** authenticated user → server authorization → domain API/RPC → Supabase → RLS + constraints → durable state → UI. No financial or identity authority was changed.

Production status: **NOT APPROVED**. No SQL migration was added or applied. No Git push, Vercel deployment, Supabase mutation or secret change was performed. RUN529 remains the accepted source of truth unless explicitly superseded.

See `docs/UPGRADE-WORKLOG-0.338.200.md` and `docs/releases/release-0.338.200-run547.md`.
