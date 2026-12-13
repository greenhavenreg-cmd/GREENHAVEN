# RUN609 — Navigation Rebalance

Date: 2026-12-04
Base: RUN608 / package version 0.338.236

## Requested navigation

Bottom navigation order is now Feed (Home), Marketplace, Ecosystem, Community, Messages, Profile. Marketplace opens the existing browse surface and keeps the shared bottom navigation visible; Ecosystem opens the existing ecosystem directory, and Community navigates to the existing communities tab. The canonical `BOTTOM_NAV_IDS` registry is updated to match.

The shared surface header replaces its notification-bell action with a Discovery shortcut routed to the existing Discovery tab. Cart remains in the header, including the live item-count badge. The notification bell is no longer rendered in the shared surface action group; existing notification inbox access remains through the Feed attention affordance and notification routes.

## Safety and verification

- No database, authentication, payment, Pi, wallet, or GHC ledger code changed.
- RUN609 focused static navigation checker: 10/10 passed.
- RUN607 ecosystem directory checker retained.
- Full Next.js build and browser/device verification remain required before production certification.
