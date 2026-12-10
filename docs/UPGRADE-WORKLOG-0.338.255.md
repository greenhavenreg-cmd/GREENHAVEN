# RUN643 — Community event participation lifecycle

Date: 2026-12-07  
Candidate version: `0.338.255`  
Parent candidate: RUN642 `0.338.254`

## Scope

This focused continuation hardens the Community event RSVP experience across the UI, Community hub, page-level wiring, shared GHC context and existing server endpoint.

## Implemented

- Exposes the server-supported three-state RSVP model: `going`, `maybe`, and `declined`.
- Adds accessible, explicit RSVP controls rather than a single ambiguous Attend/Cancel toggle.
- Keeps client RSVP state unchanged when the write fails; surfaces busy and error states.
- Wires the canonical RSVP state through PremiumCommunityHub and CommunitiesScreen into `rsvpCommunityEvent`.
- Updates the shared event projection after server confirmation, including the viewer's exact RSVP status and going-attendee roster.
- Preserves the existing server-authoritative endpoint, membership authorization, rate limiting and database RPC. The existing SQL RPC already validates the three statuses and counts only `going` responses.
- Retains the legacy boolean callback as a compatibility path for existing EventCard consumers.
- Adds a focused static contract check and runs it as the first `verify:static` gate.

## Verification

- `scripts/check-run643-community-rsvp-lifecycle.mjs`: 13/13 passed.
- Existing server-side RSVP RPC supports all three statuses; no database migration is required for this change.

## Not claimed

No live database, browser, Android, Pi Browser, multi-account or production deployment test was performed in this pass. This is a source-level candidate, not production certification.
