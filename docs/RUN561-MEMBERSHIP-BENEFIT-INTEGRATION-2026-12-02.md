# RUN561 — Membership benefit integration and tier-policy consolidation

**Package:** `gh-connect@0.338.214`  
**Parent candidate:** RUN560 (`0.338.213`)  
**Accepted baseline:** RUN547 (`0.338.200`) — unchanged  
**Release status:** NOT APPROVED

## Scope and implementation

RUN561 continues the Membership audit by moving the numeric tier limits into the same pure shared policy catalogue as the tier entitlements. The browser Membership domain and server benefit projection now read the same values, removing a second copy of photo, story, boost, earning and fee-discount limits.

A new authenticated endpoint, `GET /api/membership/benefits`, returns a private, no-store, server-authoritative benefit snapshot for the requesting account. It reads the durable entitlement store, applies expiry and perpetual-compensation rules, projects only the effective tier, and returns:

- included/not-included state for each canonical entitlement;
- current release state and whether the feature is genuinely usable now;
- numeric plan-feature state and tier limits;
- the data source and expiry context for diagnostics;
- a tier-progression invariant showing that VVIP is a strict superset of VIP.

Store failures return 503. The endpoint does not accept a user ID, tier, entitlement list or limit from the client. The projection is a reusable contract for destination surfaces to wire feature gates without trusting browser state.

## Benefit audit and safe activation

The catalogue still only marks VIP/VVIP badges as available and creator/business tools as limited. The current source does not contain complete durable consumer paths for the remaining advertised items (including boosts, media limits, daily boosts, GHC multipliers, fee discounts, storage, advanced discovery/matching, Community advanced tools, Marketplace advanced tools, story analytics, priority support and exclusive experiences). RUN561 deliberately does not relabel those features as enabled or remove fail-closed spend protections. Doing so would misrepresent the product and risk charging members for a benefit they cannot use.

Tier limits are now monotonic: VIP exceeds Free for all listed quantitative limits and VVIP exceeds VIP. VVIP contains every VIP entitlement plus additional entitlements. These numeric values remain disclosed as planned limits, not active service guarantees, until each consuming path enforces them.

## Community section review

The Community hub's existing board, announcements, polls, events, resources, member directory, moderation and separate Chat navigation were reviewed at source-contract level. Existing community writes continue to use authenticated server routes, bounded request bodies, rate limits, HTTPS/resource URL validation and durable RPCs. Community membership and Chat participation remain separate. Membership tier does not override community ownership/moderator role permissions. The Community premium tools remain not enabled until their advanced benefit path is implemented end-to-end; this avoids silently restricting existing free community owners or pretending a tier can bypass community governance.

## 130-control verification design

Ten controls each across thirteen areas: authority; canonical policy; tier fairness; benefit projection; entitlement release truth; numeric feature truth; Membership screen; Community wiring; Community safety; economy safety; tier entitlement coverage; API/release integrity.

## Verification boundary

RUN561 focused source contract and runtime policy tests are recorded in the worklog. These do not replace a supported Node 24.15.0 dependency-backed typecheck, lint, Next.js production build, live Testnet, two-account and device acceptance. No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change was performed. RUN547 remains the accepted baseline and production remains **NOT APPROVED**.
