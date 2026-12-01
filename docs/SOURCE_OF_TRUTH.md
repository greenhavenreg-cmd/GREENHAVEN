> Latest generated review candidate: `gh-connect@0.338.196` / RUN543 (1 December 2026), derived from RUN542. It adds Community membership truth, Chat separation, outgoing request management and durable event/resource workflows. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

## RUN543 — Community production readiness (1 December 2026)

- Active membership is only shown after the authenticated join API confirms `active`; pending requests remain pending.
- Community membership no longer auto-grants realtime Chat membership.
- Ordinary group chats are not classified as Communities based on display name alone.
- Authenticated users can list and cancel their own pending join requests through a restricted RPC.
- Verified managers can create events and publish resources through existing durable platform RPCs.
- Event RSVP is initialized from server state and cancellation is persisted as `declined`.
- New migration: `20261201170300_run543_community_outgoing_join_requests.sql` (not applied).

**Current package identity:** `gh-connect@0.338.196`  
**Current source version:** `0.338.196`  
**Status:** Source candidate only; not deployed. Full static verification, dependency-backed build and Android/Pi Browser acceptance remain pending. The user-designated source of truth remains RUN529 until explicitly superseded.


Older release notes and historical worklogs are legacy documents; they remain evidence only and must not override this latest candidate record or the user-designated RUN529 source of truth.
