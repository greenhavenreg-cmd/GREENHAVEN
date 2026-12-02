# CURRENT BUILD CONTEXT — 0.338.202 RUN549 (2026-12-02)

**Current source version:** `0.338.202` (review candidate; accepted archive remains RUN547). **Current review candidate:** `gh-connect@0.338.202`. RUN547 (`0.338.200`) remains the user's accepted source archive; RUN548 is the preceding review candidate. Historical migration/programme closeout references RUN447 and RUN443 remain preserved and do not override this baseline. The harmonized programme remains `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` (RUN385 historical increment).

## RUN549 implementation
- **Deployment type repair:** typed `Conversation.pendingJoinRequests` metadata; canonical role literal; normalized, deduplicated and bounded pending-request cache updates.
- **Home/Feed:** filter changes invalidate stale pagination, release locks and reset the visible page; search is bounded at both UI and event ingress; merged post IDs are deduplicated; malformed IDs and invalid cursors are rejected; pagination failures retain a retryable error; Reset All also clears search.
- **Community:** retains the 80-control cumulative audit across eight areas; membership request cache updates are now typed and sanitized without conflating pending requests with active members or Chat participants.
- **Verification:** RUN549 12/12; RUN548 8/8; RUN547 52/52; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN542 14/14. Full `npm run verify:static` was attempted but exceeded the local execution time limit before its final summary; a complete green run is not claimed. Focused subsystem gates and release metadata checks listed in the RUN549 worklog passed.
- **Runtime:** workspace Node 22.16.0; project requires Node `^24.15.0`. Dependency-backed typecheck, lint and production build under Node 24 remain outstanding.
- **Release boundary:** no SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. Production remains **NOT APPROVED**.

See `docs/UPGRADE-WORKLOG-0.338.202.md`.
