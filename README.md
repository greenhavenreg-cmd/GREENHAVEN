> Latest generated review candidate: `gh-connect@0.338.201` / RUN548 (1 December 2026), derived from the user-supplied RUN546 archive. It is not deployed and does not replace the user-designated RUN547 source of truth unless accepted.

# GreenHaven GH-CONNECT — RUN548 Discovery & Community Second Pass

**Package candidate:** `gh-connect@0.338.201`  
**Candidate:** RUN548 — Discovery & Community Second-Pass Production Hardening  
**Parent candidate:** RUN546 (`0.338.199`)  
**Current source version:** `0.338.201`

RUN548 closes additional Discovery privacy/data-integrity gaps and strengthens Community directory, membership, detail, Board, Chat, polls, events/resources and member/governance lifecycle controls. The cumulative Community matrix covers eight areas × ten controls (80 total). It also restores the missing credential-free `.env.example` required by the existing build gates.

Verification: RUN548 52/52; RUN546 40/40; RUN542 14/14; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN468 passed; RUN449 6/6; RUN541 18/18; RUN451 5/5; RUN314 15/15. TypeScript syntax transpilation passed for eight changed TS/TSX files. Full static verification was re-run after synchronizing release pointers; see `docs/UPGRADE-WORKLOG-0.338.201.md` for the exact result. Workspace Node 22.16.0 does not satisfy the project requirement `^24.15.0`; dependency-backed typecheck, lint and Next.js production build remain outstanding.

**Architecture remains:** authenticated user → server authorization → domain API/RPC → Supabase → RLS + constraints → durable state → UI. No financial or identity authority was changed.

Production status: **NOT APPROVED**. No SQL migration was added or applied. No Git push, Vercel deployment, Supabase mutation or secret change was performed. RUN547 remains the accepted source of truth unless explicitly superseded.

See `docs/UPGRADE-WORKLOG-0.338.201.md` and `docs/releases/release-0.338.201-run548.md`.
