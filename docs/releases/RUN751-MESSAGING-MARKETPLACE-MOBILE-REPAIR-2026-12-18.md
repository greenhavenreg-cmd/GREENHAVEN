# RUN751 — Messaging and Marketplace Mobile Repair

Date: 2026-12-18
Baseline archive: RUN750 Mainnet withdrawals locked
Release candidate: 0.338.286

## Changes

- Reworked the conversation header as a semantic, width-constrained responsive header.
- Kept the full action toolbar on wider screens and moved secondary actions into the overflow menu on narrow screens, preserving details, shared media, search, voice call, video call, profile, report and block actions.
- Added explicit truncation and minimum-width rules so participant names and presence text cannot collapse into a one-character-per-line column on narrow Pi Browser/mobile viewports.
- Replaced the misleading Community rejoin advice shown after a generic direct-message failure with honest server-confirmation guidance. The composer continues to restore the unsent draft.
- Added marketplace listing-grid spacing, card focus treatment, responsive content constraints and reduced-motion handling without changing listing, inventory, payment, checkout, seller or payout authority.
- Added RUN751 static contract checks and registered them in `verify:static`.

## Verification

- RUN751 messaging and marketplace mobile repair: 10/10.
- RUN691 messaging delivery contracts: 17/17.
- RUN540 message header density: 11/11.
- RUN648 marketplace relationships: 39/39.
- RUN649 marketplace reviews: 38/38.
- RUN650 marketplace negotiation and buyer protection: 67/67.
- RUN651 cross-service workflow: 20/20.
- RUN652 marketplace notification bridges: 17/17.
- RUN410 marketplace maturity: 10/10.
- RUN411 marketplace commerce reliability: 12/12.
- Phase 3 marketplace premium: 25/25.
- Phase 4 marketplace cart: 10/10.
- Marketplace search quality: 6/6.

## Safety and outstanding acceptance

- Mainnet withdrawals remain disabled; this release does not enable withdrawal, A2U or settlement execution.
- No Supabase migration was applied.
- The current server-side messaging policy remains fail-closed for blocked users and recipients whose messaging privacy setting is explicitly restrictive or not yet configured. The new UI does not bypass recipient privacy.
- The observed delivery failure still requires authenticated two-account acceptance on each environment to establish the precise live failure cause. No claim of successful real-user message delivery is made from static checks alone.
- Full Node 24.15.0 typecheck, lint and build are required. The available local runtime is Node 22.16.0 and project dependencies are not installed in this working container.
- Testnet and Mainnet deployments must be separately reviewed and accepted; no Mainnet production promotion is authorized by this change.
