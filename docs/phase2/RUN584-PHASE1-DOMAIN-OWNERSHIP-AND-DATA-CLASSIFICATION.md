# RUN584 — Phase 1 domain ownership and data classification

**Baseline:** RUN583 review candidate; RUN547 remains the accepted baseline.  
**Purpose:** Define initial ownership boundaries and security/data-handling defaults before broad reconstruction.  
**Evidence type:** Architecture policy plus source-tree mapping; not a proof that all current imports comply.

## 1. Domain ownership model

| Domain family | Primary source boundary | Owns | Must not own |
|---|---|---|---|
| Identity and access | `lib/identity/`, `lib/auth/`, `lib/security/`, `lib/server/identity/` | Principal resolution, sessions, auth assurance, account lifecycle and sensitive step-up policy | Wallet balances, seller inventory or UI-only authorization |
| Social graph and discovery | `lib/social/`, `lib/discovery/`, `lib/matching/`, `lib/search/` | Connections, discovery preferences, match/search ranking contracts | Financial settlement or privileged role assignment |
| Feed and engagement | `lib/feed/`, `lib/engagement/`, `lib/curation/`, `lib/server/feed/`, `lib/server/engagement/` | Posts, feed pagination, reactions, views, curation and engagement projections | Identity proof, payment ledger or arbitrary moderation powers |
| Community and messaging | `lib/community/`, `lib/messaging/`, `lib/realtime/`, corresponding server modules | Membership, community roles, conversation state, message delivery and realtime contracts | Treating community membership as chat membership without explicit policy |
| Profile and creator | `lib/profile/`, `lib/creator/`, `lib/reputation/` | Profile projections, creator content/entitlements and reputation signals | Account authentication or ledger authority |
| Wallet and economy | `lib/wallet/`, `lib/economy/`, `lib/rewards/`, `lib/missions/`, `lib/content-reward/`, `lib/server/economy/` | Ledger projections, reward eligibility, holds, claims and financial state transitions | Client-provided balances, payment-provider truth or operator identity |
| Payments and commerce | `lib/payments/`, `lib/gh-pay/`, `lib/commerce/`, `lib/marketplace/`, `lib/server/payments/`, `lib/server/marketplace/` | Checkout, order, payment-intent, fulfilment and refund contracts | User principal issuance or bypass of economy ledger invariants |
| Ecosystem and research | `lib/ecosystem/`, `lib/research/`, `lib/geography/`, `lib/ads/` | Service catalogue, research evidence and domain-specific vertical logic | Promotion of planned services to operational without readiness evidence |
| Platform and operations | `lib/platform/`, `lib/backend/`, `lib/server/platform/`, `lib/server/release/`, `lib/server/operator/` | Runtime config, health, release gates, operator-only orchestration | End-user authorization inferred from hidden UI |
| Shared contracts and presentation | `lib/contracts/`, `lib/domains/contracts/`, `lib/design-system/`, `lib/ui/`, `components/ghc/design-system/` | Stable cross-domain types, UI primitives and design tokens | Domain business rules, secret access or direct database writes |

Directory ownership is a target boundary. Existing exceptions must be documented and migrated incrementally; no bulk file move is implied by this table.

## 2. Role and capability baseline

| Principal | Default scope | Sensitive capability rule |
|---|---|---|
| Anonymous visitor | Public routes and explicitly public content only | No private profile, message, wallet, research or account data |
| Authenticated member | Own account and resources explicitly shared with them | Session principal is the authorization source; request-supplied user IDs are not authority |
| Buyer | Own cart, checkout, orders and buyer-visible seller information | Cannot read another buyer's order or mutate seller inventory |
| Seller/provider | Own storefront, listings, service requests and seller-side orders | Cannot read unrelated buyer private data or settle own payouts outside approved server flow |
| Creator | Own creator profile/content and authorized earnings views | Cannot mint earnings, alter ledger or approve own privileged settlement |
| Community moderator | Explicitly assigned community moderation scope | No global admin or financial operator rights by virtue of moderator role |
| Operator | Explicitly granted operational workflows | Step-up authentication, scoped approvals and immutable audit evidence for sensitive actions |
| Administrator | Explicit platform governance scope | Least privilege, separation of duties and audited elevation; admin UI visibility alone grants nothing |

Capabilities are additive only through explicit server/database policy. Role names, profile metadata and client flags must not independently authorize a sensitive action.

## 3. Data classification and handling

| Class | Examples | Storage/access | Cache and telemetry |
|---|---|---|---|
| Public | Public service descriptions, public profile fields, published public posts | Public read only when explicit publication policy allows | Public cache only for stable published data; analytics may aggregate |
| Internal | Feature configuration, non-secret operational metadata, service registry | Authenticated/internal access according to owner | No secrets in logs; cache by version/freshness |
| Personal | Private profile fields, preferences, connections, private posts, message metadata | Owner/participant authorization and purpose-limited access | Private/no-store by default; minimize telemetry and retention |
| Sensitive | Auth tokens, session identifiers, PIN proofs, identity evidence, private message bodies, research participant data | Server-only or narrowly scoped encrypted storage; strict access/audit | Never public cache; redact logs; avoid analytics payloads |
| Financial | Ledger entries, balances, payout destinations, payment receipts, withdrawal requests | Server-authoritative ledger and owner/operator scoped policies | No shared/public cache; no raw payment or wallet secrets in logs |
| Secret | Supabase service-role credentials, signing keys, provider secrets, private keys | Secret manager/environment server-only; rotate through approved procedure | Never emit to client bundles, logs, telemetry, reports or artifacts |

Classification follows the highest sensitivity of combined payloads. A derived projection does not become public merely because it is read-only.

## 4. Cross-cutting contract rules

- Resolve principal from the verified session/token on the server; ignore or compare any client user identifier as a consistency assertion, never as authority.
- API handlers validate schema, bound body size, enforce method-specific authorization and return stable typed errors.
- Financial mutations require idempotency, atomic database enforcement, immutable ledger evidence and explicit ambiguous-outcome recovery.
- Private/account-specific responses use no-store or a cache key with proven principal scoping; public CDN caching is prohibited for financial or private data.
- Realtime channels and storage objects require independent authorization; hiding UI controls does not secure either.
- Events distinguish command accepted, domain state committed and external provider delivery. Do not emit success before authoritative confirmation.
- Logs carry correlation and audit identifiers, not secrets, full private bodies, PINs, access tokens or raw payment credentials.

## 5. Migration and database authority

- Migration source is versioned in `supabase/migrations/`; applied state must be queried separately for each target environment.
- Testnet and Mainnet are separate authorities. A migration present in source or a manifest is not evidence of application.
- Review table RLS, `USING`, `WITH CHECK`, grants, function EXECUTE ACL, `SECURITY DEFINER`, `search_path`, owner role and referenced objects as one security unit.
- Validate privileged SQL in disposable PostgreSQL before any operator-authorized live rollout.
- Use expand/contract, backfill verification, constraints, forward repair and rollback planning. Never rewrite historical migrations already applied to a target environment.

## 6. Phase 1 evidence still required

- Complete route-to-domain and import-direction graph, including all overlays and workers.
- Two-account tests for owner, participant, seller, moderator, operator and administrator boundaries.
- Target Testnet/Mainnet catalog snapshots for RLS, grants, policies and function ACLs.
- Secret scan and client-bundle proof on a production build.
- Data retention, export and deletion mapping for each sensitive domain.

This policy is the target architecture. It does not certify current runtime behavior or remote database configuration.


## RUN638 — Productivity domain ownership addition

Productivity is a distinct server-owned domain. `lib/architecture/domain-ownership.ts` assigns `lib/server/productivity` and `app/api/productivity` to the Productivity authority, with `components/ghc/productivity-workspace.tsx` as a client read/interaction surface only. Project membership, task ownership, assignments, recurrence, reminders, milestones and approvals remain server-authoritative. The route mutation registry assigns `/api/productivity` to this domain; creator publishing and premium curation remain Feed-owned.
