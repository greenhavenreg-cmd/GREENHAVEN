# RUN584 — Phase 1 Architecture Authority and Platform Inventory

**Package:** `gh-connect@0.338.224`  
**Input candidate:** RUN583 (review-only)  
**Accepted user baseline:** RUN547 (`0.338.200`)  
**Status:** Phase 1 implementation increment; not production certification.

## Executive result

RUN584 consolidates source-derived platform inventory, navigation authority, service status, domain ownership, design-system contracts and release lineage into one reproducible architecture authority report. It deliberately distinguishes file presence, shell mounting, registry status and production readiness.

## 1. Repository topology (source inventory)

- App Router source files: **378**
- Page files: **14**
- Layout files: **1**
- API route handlers: **339**
- CSS files: **20**
- Supabase SQL migrations: **288**
- Top-level lib domains/modules: **58**
- Service registry entries detected: **44**

These counts describe the checked-out source tree. They do not establish runtime use, remote migration application or production availability.

### API route distribution

| Route group | Source handlers |
|---|---:|
| (non-api) | 2 |
| account | 2 |
| admin | 8 |
| ads | 1 |
| analytics | 2 |
| auth | 13 |
| business | 1 |
| communities | 14 |
| community-statistics | 1 |
| connections | 3 |
| economy | 52 |
| ecosystem | 2 |
| engagement | 1 |
| field | 10 |
| governance | 2 |
| health | 4 |
| identity | 4 |
| internal | 8 |
| marketplace | 35 |
| matching | 2 |
| media | 6 |
| membership | 5 |
| messaging | 21 |
| notifications | 4 |
| openmind | 1 |
| operator | 7 |
| payments | 17 |
| pi | 2 |
| premium | 4 |
| productivity | 14 |
| profile | 2 |
| public | 2 |
| realtime | 1 |
| referral | 3 |
| release | 3 |
| reports | 1 |
| research | 23 |
| security | 1 |
| social | 49 |
| system | 2 |
| validation-key | 1 |
| verification | 2 |
| webhooks | 1 |

### App Router pages and layouts

| Kind | Source path |
|---|---|
| Page | `app/admin/a2u-qualification/page.tsx` |
| Page | `app/admin/treasury/page.tsx` |
| Page | `app/curation-studio/page.tsx` |
| Page | `app/field/admin/evidence/page.tsx` |
| Page | `app/field/page.tsx` |
| Page | `app/field/studio/page.tsx` |
| Page | `app/page.tsx` |
| Page | `app/portal-setup/page.tsx` |
| Page | `app/privacy/page.tsx` |
| Page | `app/productivity/page.tsx` |
| Page | `app/r/[slug]/page.tsx` |
| Page | `app/signin/callback/page.tsx` |
| Page | `app/support/page.tsx` |
| Page | `app/terms/page.tsx` |
| Layout | `app/layout.tsx` |

## 2. Navigation authority decision

**Canonical source:** `lib/navigation/destinations.ts`.  
**Mounted shell consumer:** `components/ghc/app.tsx`.  
**Compatibility-only legacy metadata:** `lib/navigation/primary-tabs.ts` (deprecated; no new consumers).

The canonical catalogue owns destination IDs, destination type, category, status, alias resolution and the visible bottom-navigation IDs. The shell owns actual rendering and transition state. These are intentionally separate responsibilities.

- Catalogue destinations detected: **15**
- Shell tab panels detected: **7** (${tab}, home, discover, matches, communities, messages, profile)
- Visible bottom navigation IDs: **home, ecosystem, marketplace, communities, messages, profile**
- Deep-link aliases detected: **43**

| Destination | Label | Kind | Category | Registry status |
|---|---|---|---|---|
| home | Home | tab | core | ACTIVE |
| discover | Discover | tab | core | ACTIVE |
| matches | Matches | tab | social | ACTIVE |
| communities | Communities | tab | social | ACTIVE |
| messages | Messages | tab | core | ACTIVE |
| profile | Profile | tab | core | ACTIVE |
| create | Create | overlay | core | ACTIVE |
| wallet | Wallet | overlay | value | ACTIVE |
| rewards | Rewards | overlay | value | ACTIVE |
| membership | Membership | overlay | value | ACTIVE |
| settings | Settings | overlay | tools | ACTIVE |
| help | Help | overlay | tools | ACTIVE |
| ecosystem | Ecosystem | overlay | tools | ACTIVE |
| marketplace | Marketplace | service | commerce | ACTIVE |
| cart | Cart | overlay | commerce | ACTIVE |

### Navigation invariants

- Matches remains a secondary/deep-link tab; it is not inserted into the visible six-item bottom bar.
- Wallet, Rewards, Membership, Settings, Help, Ecosystem and Create are secondary/overlay destinations, not new primary tabs.
- Marketplace and Cart remain distinct destinations; aliases `store`, `market` and `shop` resolve to Marketplace, not Discover.
- A catalogue status is metadata. The mounted shell must still enforce actual access and availability.
- Alias changes require compatibility tests before removal; never silently redirect a previously supported deep link.

## 3. Ecosystem service availability

| Status | Entries detected |
|---|---:|
| ACTIVE | 18 |
| BETA | 0 |
| COMING_SOON | 26 |
| UNAVAILABLE | 0 |

Service status must remain truthful. ACTIVE is not a substitute for backend, payment, support, operational and compliance readiness. BETA requires an explicit limited-release posture. COMING_SOON and UNAVAILABLE must not expose fake operational journeys.

## 4. Domain ownership map (first-level source boundaries)

| Domain/module | Source files | Initial ownership boundary |
|---|---:|---|
| `lib/active-upgrades/` | 12 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/ads/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/architecture/` | 4 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/auth/` | 5 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/backend/` | 4 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/calls/` | 6 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/client/` | 8 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/commerce/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/community/` | 6 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/compliance/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/composer/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/content-reward/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/contracts/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/creator/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/curation/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/design-system/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/discovery/` | 4 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/domains/` | 113 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/e2e/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/economy/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/ecosystem/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/engagement/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/feed/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/filtering/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/geography/` | 7 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/gh-pay/` | 5 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/i18n/` | 9 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/identity/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/integrity/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/legal/` | 4 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/marketplace/` | 24 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/media/` | 11 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/messaging/` | 10 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/missions/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/navigation/` | 6 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/offline/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/payments/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/platform/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/presence/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/product/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/profile/` | 5 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/realtime/` | 8 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/referral/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/reputation/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/research/` | 2 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/rewards/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/risk/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/routing/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/search/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/security/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/server/` | 179 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/social/` | 18 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/social-economy/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/theme/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/trust/` | 1 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/ui/` | 8 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/ux/` | 3 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |
| `lib/wallet/` | 8 | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |

This is a first-level ownership proposal derived from directory boundaries, not a claim that every import already respects the boundary. Cross-domain import and dependency-direction analysis remains a Phase 1 exit item.

## 5. Design-system authority

- Runtime token aliases: `app/gh-design-system.css`.
- Typed token map: `lib/design-system/tokens.ts`.
- Canonical navigation decision: `docs/architecture/ADR-0001-CANONICAL-NAVIGATION-AUTHORITY.md`.
- Domain ownership and data classification: `docs/phase2/RUN584-PHASE1-DOMAIN-OWNERSHIP-AND-DATA-CLASSIFICATION.md`.
- Opt-in shared primitives: `components/ghc/design-system/primitives.tsx`.
- Foundation stylesheet is loaded after `globals.css` and before premium overlays in `app/layout.tsx`.
- New surfaces opt in with `data-gh-foundation`; existing legacy surfaces are not globally restyled by this increment.
- Theme values alias existing GreenHaven semantic variables; no new brand palette is imposed.
- Touch targets, visible focus, reduced motion, high contrast and forced-colors behavior are explicit foundation contracts.

### CSS inventory

- `.reconciliation/variants/main/app/gh-wallet-premium.css`
- `.reconciliation/variants/testnet/app/gh-wallet-premium.css`
- `app/gh-design-system.css`
- `app/gh-executive-premium.css`
- `app/gh-experience-atlas-run681.css`
- `app/gh-experience-elite-run677.css`
- `app/gh-experience-polish.css`
- `app/gh-immersive-experience-run725.css`
- `app/gh-mainnet-experience-run684.css`
- `app/gh-premium-overhaul.css`
- `app/gh-premium-system-v3.css`
- `app/gh-product-experience-v2.css`
- `app/gh-product-wide-first-wave-run721.css`
- `app/gh-screen-refinement-run723.css`
- `app/gh-signature-stripes-run720.css`
- `app/gh-success-moment.css`
- `app/gh-unified-liquid-experience-run722.css`
- `app/gh-wallet-premium.css`
- `app/gh-world-class-run685.css`
- `app/globals.css`

## 6. Data and backend authority references

- Screen-to-data graph: `docs/phase2/RUN581-SCREEN-DATA-DEPENDENCY-TRACE.md` (ten screen roots; source import graph).
- Financial API boundary: `docs/phase2/RUN582-FINANCIAL-API-BOUNDARY-AUDIT.md`.
- Financial route → helper → RPC → migration trace: `docs/phase2/RUN583-FINANCIAL-RPC-SQL-AUTHORITY-TRACE.md`.
- RLS, grants, SECURITY DEFINER, provider verification and service-role claims remain source-level until checked against each target database and runtime secret configuration.
- Migration file presence does not prove applied state. Testnet and Mainnet histories must be reconciled independently before migration promotion.

## 7. Authority and release lineage

- RUN547 is the accepted user baseline.
- RUN583 is the current input review candidate; RUN584 is a new review candidate derived from it.
- Package version remains `0.338.224`.
- No production database mutation, GitHub push, Vercel deployment, provider payment, secret rotation or scheduler activation is performed by this package.
- Production remains NOT APPROVED until the full release gate is evidenced and the owner explicitly approves promotion.

## 8. Phase 1 exit gaps (must close before Phase 2 authorization)

1. Full mounted-surface inventory for every modal, drawer, nested tab, admin view, public route, worker and feature-flagged branch.
2. Route-to-provider-to-domain-to-API-to-table/RPC/storage/realtime/worker graph for all production-visible destinations (RUN581 is ten-root coverage, not complete coverage).
3. Permission/data-classification matrix covering anonymous, authenticated, owner, buyer, seller, creator, moderator, operator and administrator capabilities.
4. Cross-domain import/dependency-direction audit and documented ownership exceptions.
5. Design-token duplicate and CSS specificity report across all legacy premium styles, with measured dark/light contrast and mobile/desktop visual snapshots.
6. Screen capture baseline for every released destination at mobile/tablet/desktop and light/dark; no browser baseline is claimed here.
7. Target-environment migration history, schema, grants, RLS and RPC ACL reconciliation for Testnet and Mainnet.
8. Exact Node 24.15.0 dependency-backed typecheck, lint, build, unit/contract/E2E, accessibility and performance evidence.
9. Service readiness evidence for every ACTIVE/BETA registry entry, including owner, route, data contract, permission, support and operational monitor.
10. Prioritized P0–P3 backlog with named technical owners, acceptance evidence, rollback and approval boundaries.

## 9. Reproduction

Run `npm run inventory:run584` to regenerate this report and `npm run audit:run584` to run its authority assertions. The report is intentionally generated from the checked-out source and should be regenerated after route, registry, navigation, migration or domain-topology changes.

---

**Phase 1 status:** substantially advanced; **not closed**. Phase 2 reconstruction is not authorized by this report alone.
