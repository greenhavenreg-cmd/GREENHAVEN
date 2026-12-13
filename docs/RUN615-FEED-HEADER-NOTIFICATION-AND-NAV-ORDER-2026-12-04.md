# RUN615 — Feed Notification Bell and Navigation Order

**Date:** 4 December 2026  
**Base:** RUN614 — `0.338.236`  
**Scope:** Source-only Feed header and bottom-navigation presentation repair.

## Changes

- Restored the existing `NotificationBell` component in the Feed header action row, after Cart and Discovery. Its unread count, durable notification refresh, accessible label, and full notification centre remain implemented by the existing component.
- Lazy-loaded the notification centre and enabled it through an explicit `showNotifications` prop on the Feed only; secondary surfaces using the shared action component do not get duplicate bell controls.
- Reordered the visible six-item bottom navigation to **Feed · Ecosystem · Marketplace · Community · Messages · Profile**.
- Updated the canonical navigation registries, current source-of-truth documentation, and prebuild regression assertions to match the requested order.
- Marketplace and Ecosystem event routing, shared bottom-nav persistence, Cart count/account isolation, notification stores, financial flows and migrations were not modified.

## Focused verification

- Notification center contract: 10/10.
- Phase 31 floating-header/notification settlement: 15/15.
- Navigation rebalance contract: 10/10.
- Phase 6 shell/navigation contract: 27/27.
- Phase 2 visual cohesion: 13/13.
- Phase 2 architecture decomposition: 17/17.
- Pass 24: 8/8; Pass 25: 9/9; Pass 26: 9/9; Pass 27: 10/10.
- Pass 36: 8/8; Pass 38: 12/12; Pass 40: 12/12.
- Marketplace cart upgrade: 11/11; RUN458 cart account isolation: 10/10.

These are focused source checks only. The full 577-check prebuild and supported Node 24 runtime build have not been run in this workspace. No Git push, Vercel deployment, Supabase mutation, migration application or Testnet transaction/receipt is claimed. Production remains **NOT APPROVED** pending operator Testnet receipt, migration application and successful runtime build.
