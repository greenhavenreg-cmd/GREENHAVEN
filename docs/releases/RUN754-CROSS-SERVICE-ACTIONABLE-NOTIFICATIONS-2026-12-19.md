# RUN754 — Cross-Service Actionable Notifications (2026-12-19)

## Objective

Extend the RUN753 notification-centre behaviour across marketplace listings and orders, group conversations and community activity, social posting engagement, and payment/transaction lifecycle events in both Mainnet and Testnet source variants.

## Changes

- Group and community messages carry conversation/group identifiers and open the relevant conversation from the notification bell.
- Pending group invitations are projected from the authenticated invite inbox and remain visible until accepted/declined or expired.
- Pending marketplace orders are projected from the authenticated durable order list for seller work and buyer payment steps; the projection disappears when the authoritative order status no longer needs action.
- Pending action projections are included in the bell unread count and remain unread when merely opened.
- Community invitations and join outcomes route to the community request area; announcements, events, polls and role updates route to the relevant community.
- Post comments/replies carry post, comment and parent identifiers; post reactions open the originating post. Story reactions are surfaced with a creator destination.
- Marketplace listing create/update/share, order create/update/complete and review events are mapped to marketplace notifications with listing/order identifiers.
- Payment initiated/completed/verified/failed/refunded and purchase/spend events are mapped to wallet or marketplace destinations with transaction/payment references.
- Marketplace and wallet realtime event groups include the event types consumed by the notification domain.
- New RUN754 coverage is mandatory in `prebuild:checks` and `verify:static`.

## Verification

- RUN754 cross-service notification coverage: 23/23.
- RUN754 notification bucket runtime checks: 6/6.
- RUN289 notification deep-link runtime regression: 24/24.
- RUN753 persistent pending-action notifications: 12/12.
- RUN652 marketplace notification bridges: 17/17.
- RUN664 push request hardening: 7/7.
- RUN665 report intake contract: 6/6.
- RUN752 user-facing error contracts: 11/11.
- RUN751 messaging and marketplace mobile repair: 10/10.
- RUN684 Mainnet boundary: 28/28.
- RUN683 Mainnet isolation: 17/17.
- RUN694 Mainnet payout isolation: 16/16.
- RUN725 dual-environment integrity: 16/16.

## Release boundary

This is a local source archive update. No GitHub push, Vercel deployment, production promotion, Supabase migration or live transaction was performed. Full Node 24.15.0 typecheck/build and live two-account/device acceptance on both environments remain required. Existing notification preferences, authentication, membership/privacy checks, block/mute behaviour and financial authority boundaries remain in force. Mainnet withdrawals remain disabled.
