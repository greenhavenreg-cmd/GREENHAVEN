# RUN581 — Screen-to-Data Dependency Trace

**Baseline:** RUN580 (`gh-connect@0.338.224`).
**Method:** bounded static import-graph traversal from ten mounted screen entrypoints. Direct literal `/api/*`, Supabase `.from()` and `.rpc()` references are collected across reachable local imports.
**Caution:** source-level evidence only; it does not prove runtime invocation, authorization correctness, RLS effectiveness, deployment availability, or successful transactions.

## Coverage summary

- Screen roots: 10 (10 entry files found).
- Unique reachable source files: 473.
- Distinct literal API references: 118.
- Distinct table references: 0.
- Distinct RPC references: 0.
- Unresolved local imports: 0.

## Screen dependency map

| Screen | Files | API paths | Tables | RPCs |
|---|---:|---:|---:|---:|
| Home / Feed | 276 | 59 | 0 | 0 |
| Discovery | 233 | 52 | 0 | 0 |
| Matches | 212 | 35 | 0 | 0 |
| Messages | 216 | 39 | 0 | 0 |
| Profile | 280 | 63 | 0 | 0 |
| Communities | 273 | 56 | 0 | 0 |
| Settings | 203 | 36 | 0 | 0 |
| Wallet | 268 | 84 | 0 | 0 |
| Marketplace | 156 | 52 | 0 | 0 |
| Ecosystem | 16 | 3 | 0 | 0 |

### Home / Feed

Entry: `components/ghc/enhanced-feed-screen.tsx`

- Reachable source files: 276
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/community-statistics`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/engagement/pioneer-activity`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/orders`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/reports`, `/api/social/blocks`, `/api/social/challenges`, `/api/social/economy/status`, `/api/social/feed/preferences`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/polls`, `/api/social/posts`, `/api/social/presence`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Discovery

Entry: `components/ghc/discovery-grid-screen.tsx`

- Reachable source files: 233
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/orders`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/reports`, `/api/social/blocks`, `/api/social/economy/status`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/posts`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Matches

Entry: `components/ghc/match-screen.tsx`

- Reachable source files: 212
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/orders`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/social/restricts`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Messages

Entry: `components/ghc/message-screen.tsx`

- Reachable source files: 216
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/orders`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/calls`, `/api/messaging/calls/config`, `/api/messaging/conversations`, `/api/messaging/conversations/group`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/group-invites`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/social/restricts`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Profile

Entry: `components/ghc/profile-screen.tsx`

- Reachable source files: 280
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/identity/me`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/orders`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/media/health`, `/api/membership/activate`, `/api/membership/status`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/pi/staking`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/referral/attribute`, `/api/referral/code`, `/api/referral/status`, `/api/reports`, `/api/social/blocks`, `/api/social/challenges`, `/api/social/economy/status`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/polls`, `/api/social/posts`, `/api/social/presence`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Communities

Entry: `components/ghc/communities-screen.tsx`

- Reachable source files: 273
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/communities/requests`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/orders`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/reports`, `/api/social/blocks`, `/api/social/challenges`, `/api/social/economy/status`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/polls`, `/api/social/posts`, `/api/social/presence`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Settings

Entry: `components/ghc/settings.tsx`

- Reachable source files: 203
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/marketplace/orders`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/membership/status`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/social/restricts`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Wallet

Entry: `features/wallet/index.ts`

- Reachable source files: 268
- API paths: `/api/auth/logout`, `/api/auth/onboarding-complete`, `/api/auth/pi`, `/api/auth/session`, `/api/communities`, `/api/communities/create-fee?currency=PI`, `/api/communities/invitations`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/catalog?utility=1`, `/api/economy/earnings/charity`, `/api/economy/earnings/quote`, `/api/economy/earnings/registration-bonus`, `/api/economy/earnings/withdrawable`, `/api/economy/earnings/withdrawals`, `/api/economy/earnings/withdrawals/cancel`, `/api/economy/earnings/withdrawals/process`, `/api/economy/earnings/withdrawals/readiness`, `/api/economy/earnings?limit=20`, `/api/economy/overview?limit=20`, `/api/economy/packs/intent`, `/api/economy/policy`, `/api/economy/public-id/me`, `/api/economy/purchase-ghc`, `/api/economy/rewards/claim`, `/api/economy/rewards/claim-matured`, `/api/economy/rewards/pi-cashback`, `/api/economy/rewards/pi-cashback/claim`, `/api/economy/statement?limit=50`, `/api/economy/supply`, `/api/economy/utility`, `/api/economy/wallet/cross-reconcile`, `/api/economy/wallet/summary`, `/api/economy/withdrawals`, `/api/governance/moderation-log`, `/api/governance/reports`, `/api/identity/pin-recovery`, `/api/identity/wallet-authorization`, `/api/identity/withdrawal-pin`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/orders`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/membership/reconcile`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/preferences`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/notifications/push/config`, `/api/notifications/push/subscriptions`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/fulfill`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/payments/reconciliation`, `/api/payments/recovery/status`, `/api/payments/utility-status`, `/api/profile/achievements`, `/api/profile/me`, `/api/realtime/events?afterSequence=:dynamic&limit=80`, `/api/reports`, `/api/social/blocks`, `/api/social/economy/status`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/posts`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Marketplace

Entry: `components/ghc/marketplace-screen.tsx`

- Reachable source files: 156
- API paths: `/api/auth/pi`, `/api/communities`, `/api/connections/accept`, `/api/connections/decline`, `/api/connections/request`, `/api/economy/...`, `/api/economy/account`, `/api/economy/public-id/me`, `/api/marketplace/addresses:dynamic`, `/api/marketplace/checkout-groups`, `/api/marketplace/checkout-groups?limit=20`, `/api/marketplace/listing-fee`, `/api/marketplace/listings`, `/api/marketplace/offers`, `/api/marketplace/offers?role=:dynamic&limit=30`, `/api/marketplace/orders`, `/api/marketplace/reconciliation?limit=50`, `/api/marketplace/returns`, `/api/marketplace/returns?role=:dynamic&limit=30`, `/api/marketplace/reviews`, `/api/marketplace/sellers/follow`, `/api/marketplace/storefront`, `/api/matching/inbox`, `/api/matching/signal`, `/api/media`, `/api/media/:dynamic/content`, `/api/media/direct-upload-complete`, `/api/media/direct-upload-intent`, `/api/membership/activate`, `/api/messaging/conversations`, `/api/messaging/conversations?limit=:dynamic`, `/api/messaging/presence`, `/api/notifications/preferences`, `/api/payments/approve`, `/api/payments/complete`, `/api/payments/incomplete`, `/api/payments/intents`, `/api/premium/access`, `/api/reports`, `/api/social/blocks`, `/api/social/economy/status`, `/api/social/follows`, `/api/social/mutes`, `/api/social/mutes/list`, `/api/social/people/discover?limit=:dynamic`, `/api/social/posts`, `/api/social/presence`, `/api/social/reputation`, `/api/social/restricts`, `/api/social/saves`, `/api/social/saves?limit=`, `/api/social/stories`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

### Ecosystem

Entry: `components/ghc/greenhaven-ecosystem-screen.tsx`

- Reachable source files: 16
- API paths: `/api/ecosystem/charity/summary`, `/api/ecosystem/courses`, `/api/ecosystem/jobs`
- Tables: No direct .from() reference found.
- RPCs: No direct .rpc() reference found.

## API route source cross-check

| API reference | Status |
|---|---|
| `/api/auth/logout` | Route source found |
| `/api/auth/onboarding-complete` | Route source found |
| `/api/auth/pi` | Route source found |
| `/api/auth/session` | Route source found |
| `/api/communities` | Route source found |
| `/api/communities/create-fee?currency=PI` | Route source found |
| `/api/communities/invitations` | Route source found |
| `/api/communities/requests` | Route source found |
| `/api/community-statistics` | Route source found |
| `/api/connections/accept` | Route source found |
| `/api/connections/decline` | Route source found |
| `/api/connections/request` | Route source found |
| `/api/economy/...` | Not statically matched |
| `/api/economy/account` | Route source found |
| `/api/economy/catalog?utility=1` | Route source found |
| `/api/economy/earnings/charity` | Route source found |
| `/api/economy/earnings/quote` | Route source found |
| `/api/economy/earnings/registration-bonus` | Route source found |
| `/api/economy/earnings/withdrawable` | Route source found |
| `/api/economy/earnings/withdrawals` | Route source found |
| `/api/economy/earnings/withdrawals/cancel` | Route source found |
| `/api/economy/earnings/withdrawals/process` | Route source found |
| `/api/economy/earnings/withdrawals/readiness` | Route source found |
| `/api/economy/earnings?limit=20` | Route source found |
| `/api/economy/overview?limit=20` | Route source found |
| `/api/economy/packs/intent` | Route source found |
| `/api/economy/policy` | Route source found |
| `/api/economy/public-id/me` | Route source found |
| `/api/economy/purchase-ghc` | Route source found |
| `/api/economy/rewards/claim` | Route source found |
| `/api/economy/rewards/claim-matured` | Route source found |
| `/api/economy/rewards/pi-cashback` | Route source found |
| `/api/economy/rewards/pi-cashback/claim` | Route source found |
| `/api/economy/statement?limit=50` | Route source found |
| `/api/economy/supply` | Route source found |
| `/api/economy/utility` | Route source found |
| `/api/economy/wallet/cross-reconcile` | Route source found |
| `/api/economy/wallet/summary` | Route source found |
| `/api/economy/withdrawals` | Route source found |
| `/api/ecosystem/charity/summary` | Route source found |
| `/api/ecosystem/courses` | Not statically matched |
| `/api/ecosystem/jobs` | Not statically matched |
| `/api/engagement/pioneer-activity` | Route source found |
| `/api/governance/moderation-log` | Route source found |
| `/api/governance/reports` | Route source found |
| `/api/identity/me` | Route source found |
| `/api/identity/pin-recovery` | Route source found |
| `/api/identity/wallet-authorization` | Route source found |
| `/api/identity/withdrawal-pin` | Route source found |
| `/api/marketplace/addresses:dynamic` | Route source found |
| `/api/marketplace/checkout-groups` | Route source found |
| `/api/marketplace/checkout-groups?limit=20` | Route source found |
| `/api/marketplace/listing-fee` | Route source found |
| `/api/marketplace/listings` | Route source found |
| `/api/marketplace/offers` | Route source found |
| `/api/marketplace/offers?role=:dynamic&limit=30` | Route source found |
| `/api/marketplace/orders` | Route source found |
| `/api/marketplace/reconciliation?limit=50` | Route source found |
| `/api/marketplace/returns` | Route source found |
| `/api/marketplace/returns?role=:dynamic&limit=30` | Route source found |
| `/api/marketplace/reviews` | Route source found |
| `/api/marketplace/sellers/follow` | Route source found |
| `/api/marketplace/storefront` | Route source found |
| `/api/matching/inbox` | Route source found |
| `/api/matching/signal` | Route source found |
| `/api/media` | Route source found |
| `/api/media/` | Route source found |
| `/api/media/:dynamic/content` | Route source found |
| `/api/media/direct-upload-complete` | Route source found |
| `/api/media/direct-upload-intent` | Route source found |
| `/api/media/health` | Route source found |
| `/api/membership/activate` | Route source found |
| `/api/membership/reconcile` | Route source found |
| `/api/membership/status` | Route source found |
| `/api/messaging/calls` | Route source found |
| `/api/messaging/calls/config` | Route source found |
| `/api/messaging/conversations` | Route source found |
| `/api/messaging/conversations/group` | Route source found |
| `/api/messaging/conversations?limit=:dynamic` | Route source found |
| `/api/messaging/group-invites` | Route source found |
| `/api/messaging/preferences` | Route source found |
| `/api/messaging/presence` | Route source found |
| `/api/notifications/preferences` | Route source found |
| `/api/notifications/push/config` | Route source found |
| `/api/notifications/push/subscriptions` | Route source found |
| `/api/payments/approve` | Route source found |
| `/api/payments/complete` | Route source found |
| `/api/payments/fulfill` | Route source found |
| `/api/payments/incomplete` | Route source found |
| `/api/payments/intents` | Route source found |
| `/api/payments/reconciliation` | Route source found |
| `/api/payments/recovery/status` | Route source found |
| `/api/payments/utility-status` | Route source found |
| `/api/pi/staking` | Route source found |
| `/api/premium/access` | Route source found |
| `/api/profile/achievements` | Route source found |
| `/api/profile/me` | Route source found |
| `/api/realtime/events?afterSequence=:dynamic&limit=80` | Route source found |
| `/api/referral/attribute` | Route source found |
| `/api/referral/code` | Route source found |
| `/api/referral/status` | Route source found |
| `/api/reports` | Route source found |
| `/api/social/blocks` | Route source found |
| `/api/social/challenges` | Route source found |
| `/api/social/economy/status` | Route source found |
| `/api/social/feed/preferences` | Route source found |
| `/api/social/follows` | Route source found |
| `/api/social/mutes` | Route source found |
| `/api/social/mutes/list` | Route source found |
| `/api/social/people/discover?limit=:dynamic` | Route source found |
| `/api/social/polls` | Route source found |
| `/api/social/posts` | Route source found |
| `/api/social/presence` | Route source found |
| `/api/social/reputation` | Route source found |
| `/api/social/restricts` | Route source found |
| `/api/social/saves` | Route source found |
| `/api/social/saves?limit=` | Route source found |
| `/api/social/stories` | Route source found |

A route not statically matched is a review item, not proof of a broken endpoint: dynamic builders, catch-all routes, rewrites, and proxy helpers may be invisible to this scan.

## Required next security/data checks

1. Inspect every handler and shared auth middleware; verify unauthenticated behavior and identity binding.
2. Verify owner/participant and role checks, server validation, rate/body bounds, idempotency, and audit events.
3. Inspect migrations, RLS, grants, SECURITY DEFINER search paths, and service-role isolation for each table/RPC.
4. Inspect storage ownership, signed URL lifetime, MIME/size validation, and upload retry/cancellation.
5. For money/orders/rewards, verify ledger invariants, transaction boundaries, reconciliation, replay protection, and UI state truth.
6. Add positive and negative authorization integration tests; static extraction is not a substitute.

## Limits

- Traversal follows relative imports and `@/` aliases with common TS/JS extensions; package imports are excluded.
- Fragment-built API paths and generated clients may be missed.
- Table/RPC collection records literal call sites only; it does not resolve SQL, views, triggers, or transitive DB dependencies.
