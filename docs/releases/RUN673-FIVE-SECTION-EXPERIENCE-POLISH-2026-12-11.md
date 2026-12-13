# RUN673 — Five-section experience polish

**Source baseline:** `GREENHAVEN-0.338.269-RUN671-MAINNET-PREPARATION-2026-12-10.zip`  
**Package version:** `0.338.269` (source-only candidate; version held to preserve existing release contracts)  
**Scope:** Home/feed, Messages, Profile, Communities, Marketplace.

## Research-led design direction

The pass follows a restrained, consistent product-shell language rather than adding more decorative cards: clearer destination hierarchy, calm surface contrast, responsive spacing, deliberate action rails, and consistent focus and motion behaviour. Marketplace priorities are grounded in current Baymard research: make product options and purchase context clear, expose save actions, and reduce cart/checkout ambiguity around quantities, delivery and total cost. See the external research references in the accompanying implementation notes.

## Changes

- Home/feed: refined the existing editorial page intro while preserving the current feed ranking, composer, story rail, topics, creator/community discovery and post actions.
- Messages: refined the inbox title/search/filter cluster while preserving unread handling, inbox filters, private/group/community classification, durable message history, receipts, attachments and call controls.
- Profile: refined utility header and identity-cover treatment while preserving owner identity, profile editing, privacy boundaries, real counts and existing profile sections.
- Communities: applied the shared experience-header treatment to the existing collapsing header; all directory, join, governance, Board, Chat and member-access rules remain unchanged.
- Marketplace: refined the destination header and action rail while preserving browse/sell/orders/saved/cart workflows, seller trust, product data, order lifecycle and checkout safeguards.
- Added `app/gh-experience-polish.css` and imported it from the root layout. All refinements respect reduced-motion preferences and existing theme tokens.

## Verification

- RUN673 focused five-section source contract: 12/12 expected checks.
- Existing RUN663 experience-quality contract: 19/19.
- Existing RUN549 feed/community hardening: 12/12.
- Existing RUN545 messaging production contract: 37/37.
- Existing RUN557 profile/community hardening: 61/61.
- Existing RUN617 community visual system: 12/12.
- Existing RUN620 Community/Profile UX: 13/13.
- Existing RUN648 marketplace relationships: 39/39.
- Existing RUN649 marketplace reviews: 38/38.
- Existing RUN650 marketplace negotiation/protection: 67/67.

Full Next.js build, full typecheck/lint, Playwright visual run, and real-device visual acceptance were not run. The archive's pinned Node engine is `^24.15.0`; this environment has Node 22.16.0 and no complete installed dependency tree. No claim of visual certification is made.

## Mainnet and release boundaries

This is a source-only frontend experience candidate. No Supabase schema/data, RLS, payment, Pi transaction, GHC ledger, payout, reward, wallet, Vercel environment, production deployment, or GitHub repository state was changed by this UX pass. Existing Mainnet financial execution guards remain in force. The source must pass full Node 24.15+ build/typecheck/lint and Preview/real-device acceptance before deployment.

## External UX references

- Baymard, [Cart & Checkout UX Research](https://baymard.com/research/checkout-usability) — quantity controls, delivery clarity, required/optional field clarity and account-creation friction.
- Baymard, [Product Page UX Research](https://baymard.com/research/product-page) — product options, image galleries, price/purchase context, reviews and returns visibility.
- Baymard, [Marketplace UX Benchmark](https://baymard.com/ux-benchmark/collections/marketplace) — comparative benchmark coverage across leading marketplace experiences.
- Baymard, [Mobile Ecommerce UX Research](https://baymard.com/research/mcommerce-usability) — mobile-specific usability and interaction expectations.
