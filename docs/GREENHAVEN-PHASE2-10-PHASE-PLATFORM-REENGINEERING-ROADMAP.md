# GreenHaven Phase 2 — 10-Phase Platform-Wide Reconstruction & Reengineering Programme

**Planning baseline:** RUN576 (`gh-connect@0.338.224`) — supplied review candidate, not production-certified  
**Programme type:** Product, UX, architecture, data, platform, security and release transformation  
**Mandate:** Reconstruct or replace any implementation layer when evidence shows it is necessary; preserve product intent, user data, financial truth, legal obligations and security boundaries.  
**Status:** Roadmap and audit plan only. No application code, remote database, GitHub repository or Vercel deployment is changed by this document.

## 1. Executive direction

GreenHaven Phase 2 is not a styling pass. It is a platform transformation. The Rubi Network mining-app recording is a quality reference for visual hierarchy, focal metrics, concise cards, strong destination identity, clear actions and coherent navigation. Its brand, colors, illustrations, mining metaphors and proprietary screen compositions are not to be copied. GreenHaven retains its own identity and product semantics.

The transformation has permission to redesign and reengineer:

- Information architecture, page composition, navigation, responsive frames and screen hierarchy.
- Design tokens, typography, color, iconography, motion, imagery, card systems, forms, tables, dialogs, drawers and bottom sheets.
- Frontend state, data loading, caching, optimistic updates, offline behavior, error recovery and accessibility.
- Domain boundaries, service interfaces, API contracts, validation, authorization, event pipelines, background jobs and observability.
- Database schemas, indexes, constraints, RLS policies, RPCs, triggers and migrations, subject to the safety gates in this programme.
- Build, CI, dependency, environment, deployment, rollback and release engineering.

This authority is not permission to bypass security, fabricate financial or engagement data, weaken a release gate, destroy user data, silently change product terms, or apply an irreversible production migration without explicit operator approval and a verified recovery plan.

## 2. RUN576 source audit — evidence and implications

The supplied RUN576 archive contains 3,741 ZIP entries. Source inspection identified 316 files under `app/`, 290 API route files, 221 files under `components/`, 637 files under `lib/`, 799 files under `docs/`, and 289 files under `supabase/`. These are archive inventory counts, not claims that every route or module is currently released or production healthy.

The app is not a simple set of independent Next.js pages. `app/page.tsx` composes the application shell through `GHConnectApp` and a layered provider tree (Connections, Discovery, Feed, WalletRead, GHC facade, Messaging and Notifications). The shell owns destination presentation. `components/ghc/screens-complete.tsx` explicitly marks itself deprecated and not mounted by the production shell. Reengineering must trace mounted routes and actual navigation before changing a similarly named legacy component.

The source contains a meaningful domain architecture: `lib/domains/*`, server-side domain stores, API route groups, navigation registries, service registry, real-time event bus and Supabase migrations. The programme should strengthen these seams rather than flattening them into a generic mega-module.

### Specific architecture/documentation findings to resolve in Phase 1

1. `docs/CURRENT_BUILD_CONTEXT.md` still labels RUN571 as the current review candidate, while the supplied archive is RUN576. Source-of-truth and release-lineage documents need reconciliation.
2. `lib/navigation/destinations.ts` and `lib/navigation/primary-tabs.ts` describe different primary-tab sets. The canonical owner and compatibility policy need to be made explicit; do not casually merge their behavior.
3. `lib/navigation/service-registry.ts` distinguishes ACTIVE, BETA, COMING_SOON and UNAVAILABLE services. The redesign must preserve truthful availability labels and must not make a roadmap-only destination appear operational.
4. `docs/PRODUCT-ROADMAP.md` contains an approved 11-priority product sequence and a 15-section maintenance register. This Phase 2 ten-phase engineering programme is an execution framework; it must not silently reorder that approved product priority sequence.
5. The source's `AUTHORITY_MAP.md` labels itself a legacy verification fixture and points to `docs/SOURCE_OF_TRUTH.md` plus executable source. It must not be treated as the current authority map without confirming the canonical source.
6. The source records multiple outstanding production acceptance items: Node 24 runtime build/typecheck/lint, browser and device acceptance, PostgreSQL migration reconciliation, Testnet/operator acceptance, and notification delivery activation. These remain open until actually evidenced.

### Product and service coverage visible in the source

The 15-section maintenance register names: Feed, Wallet, Rewards, Membership, Profile, Settings, Communities, Messages, Marketplace, Filters, Notifications, Discovery, Matching, Payments, and Identity & Authentication.

The canonical destination catalogue includes Home, Discover, Matches, Communities, Messages, Profile, Create, Wallet, Rewards, Membership, Settings, Help, Ecosystem, Marketplace and Cart. The visible bottom navigation is Home, Discover, Messages, Communities, Cart and Profile; Wallet and other destinations are overlays/secondary destinations. The programme must validate one canonical navigation authority and preserve supported deep links.

The ecosystem service registry groups services into Social, Commerce, Education, Research & Intelligence, Transport & Logistics, Hospitality, Finance & Rewards, Charity & Impact, Media & Entertainment, and AI & Intelligence. The registry explicitly marks some services as COMING_SOON. Those planned services are included in the product architecture and design standards, but implementation/release must follow product approval, dependency readiness and truthful status controls.

The API route inventory spans account, admin, ads, analytics, auth, business, communities, connections, economy, ecosystem, engagement, field, governance, health, identity, internal, marketplace, matching, media, membership, messaging, notifications, operator, payments, Pi, profile, public, realtime, referral, release, reports, research, security, system, validation-key, verification and webhooks. The 290 route files require domain ownership, contract and authorization mapping; count alone does not establish correctness.

## 3. Programme principles and non-negotiable architecture rules

### Product and UX
- Design from user journeys and tasks, not isolated screenshots.
- Use one GreenHaven design language with context-appropriate layouts; do not force every module into identical cards.
- Every screen has deliberate loading, skeleton, empty, partial, offline, error, success, permission-denied and unavailable states where applicable.
- Every visible action has an explicit outcome, disabled/loading behavior, error recovery and analytics event where appropriate.
- Use realistic content and media; never invent views, balances, claims, ratings, inventory, availability or social proof.
- Respect reduced motion, keyboard, touch, screen-reader and low-bandwidth usage.

### Architecture and engineering
- Map mounted routes, shell ownership, data dependencies and current authority before replacing components.
- Prefer bounded domains and explicit contracts over cross-domain imports and duplicated business rules.
- Keep financial writes server-authoritative and idempotent; UI state is presentation, not ledger authority.
- Treat session identity as the authorization source; never trust a client-supplied user ID for access decisions.
- Define caching by data sensitivity and freshness; never publicly cache private/account-specific or financial data.
- Use versioned migrations, expand/contract rollout, backfills, constraints and rollback/forward-repair plans.
- Preserve compatibility with supported deep links and external integrations until migration is verified.
- Feature-flag high-risk replacements and retain a rollback path until acceptance is complete.

### Security and governance
- Apply OWASP ASVS 5.0 as the security verification catalogue, selecting assurance level per risk; high-value financial and identity paths receive stronger scrutiny.
- Enforce authorization at API/domain/database boundaries, not only by hiding UI controls.
- Validate input, encode output, protect secrets, rate-limit sensitive operations and log security-relevant events without exposing private payloads.
- Separate user, seller, moderator, operator and administrator capabilities; require step-up authentication for sensitive actions.
- No live database migration, payment-provider change, secret rotation, wallet mutation, scheduler activation or production deploy without explicit operator authorization.

## 4. The 10 phases

Each phase includes discovery, implementation, integration, test evidence, accessibility review, performance review, operational documentation and a go/no-go gate. Phases can overlap only where interfaces are stable and dependencies are recorded. Cross-cutting quality work runs continuously.

### Phase 1 — Platform discovery, design system and architecture authority

**Purpose:** Establish a reliable map of what exists, what is mounted, who owns it, and the visual/technical standards that every later phase will use.

**Scope**
- Inventory every routable page, shell destination, overlay, modal, drawer, tab, service-registry entry, admin surface and public route.
- Trace each screen to mounted components, state providers, hooks, domain services, API handlers, RPCs, tables, storage buckets, events and background workers.
- Reconcile RUN576 lineage, `CURRENT_BUILD_CONTEXT`, `SOURCE_OF_TRUTH`, approved product roadmap, release manifest and historical worklogs.
- Resolve navigation source-of-truth conflict and document alias/deep-link compatibility.
- Audit Quiet Premium / Executive Premium styles, token duplication, CSS specificity, legacy styles, component duplication and dark/light theme behavior.
- Establish design tokens for color, type scale, spacing, density, radii, elevation, borders, focus, motion, iconography and breakpoints.
- Create shared primitives: app shell, page header, section header, metric tile, list row, content card, data table, search/filter bar, tabs, action menu, form field, dialog, sheet, toast, skeleton, empty state and error state.
- Define architecture decision records (ADRs), domain ownership, API contract conventions, event naming, data classification and migration policy.

**Deliverables:** Route/screen inventory; service catalogue with truthful status; dependency and authority map; design-system specification and coded primitives; navigation ADR; domain ownership map; risk register; baseline visual and performance snapshots.

**Exit gate:** Every production-visible destination has an owner, source path, data authority, permission model, status, test plan and design-system mapping. No legacy screen is changed merely because its name resembles an active screen.

### Phase 2 — Home, Feed and social experience benchmark

**Purpose:** Deliver the reference-quality GreenHaven experience against which the rest of the platform is measured.

**Coverage:** Home dashboard; Feed; post detail; composer; stories/short video where mounted; saved content; post search and filters; creator/profile context; comments; likes and reactions; views and unique viewers; curation/upvotes/downvotes; shares; reports/moderation; discovery entry points; community-post surfaces; public/shared post routes.

**Reengineering work**
- Rebuild feed composition, post-card hierarchy, creator identity, media ratios, typography, engagement row, contextual actions and progressive media loading.
- Establish a clear Home overview with only authoritative metrics and useful next actions.
- Unify compose/publish drafts, audience selection, media upload, validation, progress, retry, cancellation and post-publish confirmation.
- Make ranking explanations, user controls and “see fewer like this” feedback transparent and durable where supported.
- Standardize engagement roster APIs and sheets, pagination, deduplication, visibility permissions and account privacy.
- Align feed, profile, community and public-post cards through shared presentation contracts while retaining context-specific affordances.
- Preserve cursor pagination, ranking semantics, moderation and privacy controls.

**Exit gate:** Create/read/update/delete and publish journeys pass with two-account privacy tests; feed pagination and ranking are deterministic; all engagement metrics have explicit definitions and server authority; media failure/retry and low-bandwidth tests pass.

### Phase 3 — Identity, onboarding, profile, account and settings

**Coverage:** Sign-in, Pi authentication/callback, onboarding, device lock/PIN, transaction PIN setup/recovery, profile, public profile, professional/creator/business identity, connections, verification, sessions, passkeys/WebAuthn, privacy, settings, notification preferences, account export, account lifecycle and recovery.

**Reengineering work**
- Simplify onboarding into a progressive, recoverable journey with clear completion state.
- Rebuild identity and profile layouts, portfolio, achievements, public/private projections, social graph and share previews.
- Consolidate security centre, session/device management, passkeys, PIN and recovery flows.
- Formalize account switching and cache invalidation across every domain.
- Make settings narrow-patch and conflict-safe; prevent stale snapshots overwriting unrelated preferences.
- Define identity assurance levels and step-up policies for sensitive operations.

**Exit gate:** Multi-account/two-user isolation, session rotation/revocation, account recovery, profile visibility, consent, data export and all sensitive authorization paths pass end-to-end tests.

### Phase 4 — Wallet, payments, economy, rewards and membership

**Coverage:** Wallet/GHC, Pi wallet consent, balances, ledger, transfers, payment requests, purchases, withdrawals, transaction PIN, earnings, missions, rewards, claims, cashback, maturity, membership plans, entitlements, renewals, referrals and financial notifications.

**Reengineering work**
- Rebuild wallet overview with available, reserved, pending, earned and spendable values clearly distinguished and reconciled to the authoritative ledger.
- Standardize payment/withdrawal confirmation, fee disclosure, quote expiry, step-up authentication, idempotency, status timelines and recovery.
- Reconcile provider events, payment intents, ledger entries and request states; model ambiguous provider outcomes explicitly.
- Rework rewards and membership as transparent entitlement journeys with clear eligibility, maturity, claim and renewal states.
- Separate financial ledger events from display/analytics events; enforce atomicity and concurrency at database/domain layer.
- Improve operator tools and reconciliation reporting without exposing privileged capabilities to ordinary users.

**Exit gate:** Disposable PostgreSQL concurrency tests; duplicate/replay/idempotency tests; provider sandbox/Testnet lifecycle; ledger invariants; account isolation; failure injection; operator reconciliation and migration review. No live money movement is part of ordinary UI acceptance.

### Phase 5 — Commerce, Marketplace, seller tools and service transactions

**Coverage:** Marketplace discovery; categories; listing detail; product variants; SKU/inventory; seller centre; storefront; cart; checkout; addresses; shipping/pickup/digital fulfilment; orders; timeline; payouts; refunds; disputes; reviews; listing reports; seller insights; services listings and booking/lead/quote flows where supported.

**Reengineering work**
- Create a consistent browse → detail → variant → cart → checkout → payment → fulfilment → receipt → review journey.
- Rebuild seller listing creation, media, variants, pricing, inventory, shipping and storefront health.
- Preserve immutable order item identity and server-authoritative price/stock checks.
- Standardize order status timeline, seller/buyer actions, refund/dispute paths and participant-only visibility.
- Treat services as distinct from physical goods: define provider profiles, service scope, location/remote delivery, quote/booking, cancellation and completion evidence only where the product supports them.
- Improve trust signals using verified, sourced facts rather than decorative badges.

**Exit gate:** Buyer/seller two-account testing; stock contention and checkout idempotency; payment and refund sandbox; fulfilment state transitions; order privacy; seller permissions; migration/concurrency tests.

### Phase 6 — Communities, messaging, notifications and collaboration

**Coverage:** Community discovery; group profiles; join/invite/requests; roles; boards/posts; chat; polls; events/resources; governance; moderation; direct/group messages; attachments; drafts; voice/media; inbox; notification bell; preferences; browser alerts; remote push and delivery operations.

**Reengineering work**
- Redesign community identity, membership states, governance, activity pulse, roles and moderation.
- Rebuild messaging inbox, conversation list, chat frame, composer, attachment preview, delivery receipts, retries and offline drafts.
- Create a notification centre with clear source health, grouped priorities, deep links, read/dismiss semantics and honest delivery status.
- Formalize real-time event contracts, replay/reconciliation, subscription lifecycle and account/device scoping.
- Keep governance persistence truthful; never present local/session-only state as durable server history.

**Exit gate:** Membership/privacy matrix, moderator/admin boundary tests, message delivery/retry and attachment security, offline/reconnect, multi-device notification tests, accessible focus management and push-provider operational proof.

### Phase 7 — Discovery, matching, search, filters and recommendations

**Coverage:** Discovery, people search, matching, connections, global search, service directory search, marketplace search, community search, event search, filter preferences, ranking and recommendation explanations.

**Reengineering work**
- Define a unified search contract: query, scopes, facets, sorting, cursor, permissions, freshness, typo/empty behavior and result metadata.
- Share search/filter UI primitives while keeping domain-owned query semantics and server-side enforcement.
- Add explainable matching and recommendation context; distinguish paid placement from organic ranking.
- Make filter state URL/deep-link compatible where safe and persist preferences at the correct account/device scope.
- Standardize keyset pagination, stable sorting, cancellation, debounce, request deduplication and stale-result protection.

**Exit gate:** Search relevance review; cross-domain privacy tests; deterministic cursor pagination; query abuse/rate-limit tests; accessibility; mobile keyboard; result-count truthfulness and performance budgets.

### Phase 8 — Ecosystem products, services and content verticals

**Coverage:** Ecosystem hub; active service directory; business/monetization; events; charity/impact; field research/surveys/reports/evidence; creator tools/studio; education and courses; transport/logistics; hospitality/hotels; media/entertainment; AI/search/knowledge services; intellectual marketplace and other registry-listed verticals.

**Reengineering work**
- Build a consistent service landing-page framework: clear purpose, status, eligibility, primary action, trust/safety, pricing/fees where relevant, support and related services.
- Preserve ACTIVE/BETA/COMING_SOON/UNAVAILABLE truth in the registry and UI; roadmap items remain non-operational until their dependencies and contracts exist.
- Define a vertical contract for each product: audience, owner, lifecycle, content/data model, permissions, transaction model, support, analytics and service-level expectations.
- Improve event discovery/RSVP, charity impact reporting, research collection/evidence workflows and creator publishing as separate domain journeys.
- Introduce a product readiness checklist before any new service is promoted to ACTIVE.

**Exit gate:** Every released service has an owner, real destination, complete primary journey, support path, data contract, permissions and operational monitoring. Coming-soon services cannot expose fake forms or imply a completed transaction.

### Phase 9 — Admin, governance, analytics, support and operational control plane

**Coverage:** Admin treasury; A2U qualification; creator rewards operations; marketplace reports; governance/moderation logs; operator tools; health endpoints; analytics events and vitals; support/help; legal pages; release and system diagnostics; internal evidence and worker queues.

**Reengineering work**
- Separate user-facing product surfaces from privileged control-plane interfaces.
- Rebuild role-scoped admin navigation, audit trails, approval workflows, case queues, treasury views and operator reconciliation.
- Define analytics taxonomy, privacy minimization, event quality and dashboard semantics.
- Standardize health/readiness/liveness checks, structured logs, traces, alerting, SLOs and incident runbooks.
- Make support and legal content discoverable, accessible and versioned.
- Harden internal worker endpoints, signed callbacks, evidence access, rate limits and operator identity.

**Exit gate:** Privilege escalation tests, immutable/auditable sensitive actions, least-privilege role checks, PII-safe telemetry, incident exercises and operational owner sign-off.

### Phase 10 — Platform-wide certification, migration and release transformation

**Coverage:** Every page, route, API, service, scheduled worker, migration, feature flag, deployment environment and supported device/browser.

**Reengineering work**
- Run full dependency-backed typecheck, lint, unit, contract, integration, end-to-end, accessibility, security and production build on the exact pinned Node runtime.
- Run visual regression across mobile/tablet/desktop, light/dark, supported browsers and Pi Browser/WebView where supported.
- Run performance testing on production-like builds and real-user telemetry; establish Core Web Vitals budgets and regression alerts.
- Verify database migration history separately for each target environment; use expand/contract, backfills, constraints, verification queries and rollback/forward-fix plans.
- Validate environment variables, secrets, CSP, headers, domains, webhook signatures, background workers, cron, storage and provider credentials.
- Run release candidate, staged rollout, smoke tests, monitoring window, rollback rehearsal and post-release review.

**Exit gate:** All critical journeys green; no unresolved P0/P1 defects; approved migration evidence; accessibility and security sign-off; production build on pinned runtime; deployment smoke tests; owner approval. A static source check alone is never production certification.

## 5. Complete coverage matrix

| Product/page/section family | Primary phase | Cross-phase dependencies |
|---|---:|---|
| App shell, home navigation, overlays, deep links | 1, 10 | All |
| Home dashboard and Feed | 2 | 1, 7, 10 |
| Post detail, composer, stories/short video, saved content | 2 | 1, 6, 7 |
| Reactions, comments, views, curation, sharing, reports | 2 | 3, 6, 9 |
| Discovery, people, matches, connections | 7 | 2, 3 |
| Profile, public profile, creator/business identity | 3 | 2, 7, 8 |
| Sign-in, Pi auth, onboarding, PIN, passkeys, sessions | 3 | 9, 10 |
| Settings, privacy, notification preferences | 3 | 6, 10 |
| Wallet, GHC, Pi consent, ledger, transfers, withdrawals | 4 | 3, 9, 10 |
| Payments, checkout rails, webhooks, reconciliation | 4, 5 | 9, 10 |
| Earnings, rewards, missions, claims, cashback | 4 | 3, 9 |
| Membership, plans, entitlements, renewals | 4 | 3, 8 |
| Marketplace browse, listings, variants, inventory | 5 | 7, 8 |
| Seller centre, storefront, orders, fulfilment, payouts | 5 | 4, 9 |
| Services listings, provider pages, service transaction flows | 5, 8 | 3, 4, 9 |
| Communities, membership, roles, governance, polls | 6 | 3, 7, 9 |
| Messages, inbox, chat, attachments, voice | 6 | 3, 9, 10 |
| Notifications, browser alerts, push delivery | 6 | 3, 9, 10 |
| Search, filters, recommendations, ranking | 7 | 1, 2, 5, 6, 8 |
| Events, RSVP, event operations | 8 | 6, 7, 9 |
| Charity, impact and donations | 8 | 4, 9 |
| Field research, surveys, reports, evidence | 8 | 3, 9, 10 |
| Creator studio, creator rewards, monetization | 8 | 2, 4, 9 |
| Education, courses, mentorship | 8 | 7, 9 (planned registry services) |
| Transport, logistics, hospitality, hotels | 8 | 5, 7, 9 (planned registry services) |
| Media, entertainment, AI, knowledge services | 8 | 2, 7, 9 (planned registry services) |
| Intellectual/digital marketplace | 5, 8 | 4, 9 (planned registry service) |
| Admin treasury, qualification, moderation, operator | 9 | 4, 5, 6, 10 |
| Analytics, health, support, legal, internal workers | 9 | All |
| CI, build, migrations, deployment, rollback | 10 | All |

## 6. Standard delivery method for every screen and service

Every unit of work follows this sequence:

1. **Inventory:** confirm route, mounted component, current behavior, consumers and release status.
2. **Journey map:** identify user goals, entry/exit paths, roles, permissions and failure paths.
3. **Data authority:** identify source of truth, read/write paths, schema, cache, events and external providers.
4. **Design:** produce responsive frames and state designs for mobile, tablet and desktop; light and dark; loading, empty, error, offline, success and restricted states.
5. **Architecture:** define component boundaries, domain contracts, state ownership, API shape and migration plan.
6. **Implementation:** build reusable UI and domain-specific workflows; remove obsolete code only after consumer analysis.
7. **Integration:** connect actual API, authorization, database and provider; no placeholder action presented as complete.
8. **Verification:** unit, contract, integration, E2E, accessibility, security, performance and visual regression.
9. **Operations:** logs, metrics, alerts, support documentation, rollback and owner handover.
10. **Release:** staged promotion with explicit approval and post-deploy verification.

### Required state design per screen

- Initial loading and progressive loading.
- First-use empty state and filtered-empty state.
- Partial data / degraded dependency state.
- Offline and reconnect state.
- Validation and permission-denied state.
- Retryable and non-retryable error states.
- Pending/submitting state with duplicate-action protection.
- Success state only after authoritative confirmation.
- Long-content, pagination and end-of-list states.
- Account switch, session expiry and stale-data state.

## 7. Quality standards and acceptance targets

- **Accessibility:** WCAG 2.2 AA target for all user-facing flows, including keyboard operation, visible focus, accessible names, contrast, reflow, motion preferences and assistive-technology review.
- **Performance:** measure production-like builds and field data; use Core Web Vitals targets of LCP ≤ 2.5s, INP ≤ 200ms and CLS ≤ 0.1 at the 75th percentile where measurement is applicable. Establish route-specific budgets rather than optimizing only the home page.
- **Responsive behavior:** mobile-first, touch-usable, tablet and desktop layouts; no horizontal overflow or clipped critical actions at supported widths.
- **Reliability:** idempotent writes for retryable operations; bounded requests; deterministic pagination; graceful dependency failure; observable background jobs.
- **Security:** OWASP ASVS-based verification; least privilege; server-side authorization; input validation; secrets isolation; secure session lifecycle; audit trails for privileged actions.
- **Data:** explicit ownership, retention, deletion/export rules, migration verification and no fabricated metrics.
- **Release:** exact runtime pin, lockfile integrity, full build/typecheck/lint, browser/device acceptance, migration reconciliation and deployment smoke tests.

## 8. Programme governance and permissions

The transformation team may redesign or replace any source-level implementation, including architecture, components, page frames, APIs, state pipelines and database design. The following remain protected controls:

- No weakening of authentication, authorization, RLS, rate limits, abuse protections or financial safeguards to make tests pass.
- No production database mutation, destructive migration, wallet/ledger change, provider payment, secret change, scheduler activation or deployment without explicit operator approval.
- No migration is considered applied because a file exists in the repository; verify target database history and schema.
- No release is called production-ready based only on static checks or generated test counts.
- Preserve user data and audit history; use backups, dry-runs, reconciliation and rollback/forward-repair plans.
- Keep a feature flag or compatibility adapter for high-risk replacements until the new path is proven.

### Change authority model

| Change type | Programme authority | Required control |
|---|---|---|
| UI, layout, cards, navigation and design system | Redesign/replace | Visual + accessibility regression |
| Client state and frontend architecture | Refactor/replace | Contract + account isolation tests |
| API/domain services | Refactor/replace | Authorization + contract + integration tests |
| Database schema/RPC/RLS | Propose and implement migration source | Disposable DB validation, target reconciliation and explicit operator approval before live apply |
| Financial logic/payment providers | Reengineer with strict preservation of ledger truth | Sandbox/Testnet, reconciliation, idempotency, operator sign-off |
| Secrets, credentials, production config | Prepare changes | Explicit owner approval and secure rotation procedure |
| GitHub push/Vercel deployment | Prepare release | Explicit release approval and deployment verification |
| User data deletion or irreversible changes | Not automatic | Explicit authorization, backup and recovery evidence |

## 9. Prioritization and sequencing

**P0 — safety and release blockers:** identity/session flaws; financial correctness; authorization/RLS; data loss; payment ambiguity; broken critical journeys; build/deployment blockers.

**P1 — core experience:** navigation, Home/Feed, Wallet, Profile, Communities, Messages, Marketplace, search, onboarding and notifications.

**P2 — platform depth:** service verticals, creator/business tools, events, charity, research, operational dashboards and advanced personalization.

**P3 — planned ecosystem products:** education, transport/logistics, hospitality, AI/knowledge, media and intellectual marketplace, only when product, operational and compliance dependencies are defined.

The existing approved 11-priority product order remains the product sequencing authority. This ten-phase programme supplies shared engineering phases and cross-cutting gates; when there is a conflict, reconcile with the approved product roadmap rather than silently changing priority.

## 10. First execution package — Phase 1

Before broad redesign begins, produce:

1. A route-by-route inventory with active/legacy/public/admin classification.
2. A page-to-component-to-provider-to-domain-to-API-to-database dependency graph.
3. A screen capture baseline for every released destination at mobile/tablet/desktop and light/dark.
4. A component and token duplication report, including mounted/unmounted status.
5. A navigation/service registry reconciliation with all aliases and deep links.
6. A product catalogue of ACTIVE/BETA/COMING_SOON/UNAVAILABLE services and their actual readiness evidence.
7. A domain authority and permission matrix for user, seller, moderator, operator and admin.
8. A migration ledger showing source migration, target environment history, readiness state and owner.
9. A runtime/build/deployment baseline using the project's exact Node version and package manager.
10. A prioritized P0/P1/P2/P3 backlog with dependencies, acceptance tests, owners and rollback plans.

**Phase 1 completion is the authorization checkpoint for large-scale reconstruction.** It prevents us from redesigning a dead component, breaking a deep link, duplicating a backend authority or accidentally treating an unlaunched service as released.

## 11. External standards and research references

- Next.js Production Checklist: server/client component boundaries, routing, data fetching/caching, accessibility, security, type safety, production build, Core Web Vitals and bundle analysis. https://nextjs.org/docs/app/guides/production-checklist
- W3C WCAG 2.2: normative accessibility requirements and conformance model. https://www.w3.org/TR/wcag/
- OWASP Application Security Verification Standard 5.0: security requirements for web applications and services, including authentication, session management, access control, validation, data protection, API security and configuration. https://asvs.owasp.org/
- Next.js deployment platform guidance: platform capability requirements and deployment behavior. https://nextjs.org/docs/app/guides/deploying-to-platforms

These standards inform the programme; they do not certify GreenHaven. Certification requires evidence from the actual implementation and target environment.

---

**Programme decision:** Adopt this as the Phase 2 master plan. Begin with Phase 1 discovery and architecture authority, then execute the approved product priorities through the ten shared phases. RUN576 remains the source baseline until a newer reviewed candidate is explicitly accepted. Production status remains whatever the verified release evidence supports; this roadmap does not change it.


## RUN578 Phase 1 execution update — 2026-12-03

**Status:** IN PROGRESS. The first additive foundation increment is implemented in the RUN578 working candidate.

Delivered in this increment:
- Canonical typed token contract: `lib/design-system/tokens.ts` (re-exported by the legacy `lib/design-system.ts`).
- Runtime semantic token aliases and opt-in primitives stylesheet: `app/gh-design-system.css`, imported after `globals.css` and before premium overlays. Existing Quiet Premium values remain the source values; no blanket redesign is applied.
- Opt-in semantic primitives: `FoundationPage`, `FoundationSectionHeading`, `FoundationSurface`, `FoundationMetric`, and `FoundationState` in `components/ghc/design-system/primitives.tsx`. They are presentation-only and do not own routing, API calls, authorization or financial values.
- Navigation authority decision: the mounted app imports `lib/navigation/destinations.ts`; `lib/navigation/primary-tabs.ts` has a divergent tab set and is now marked deprecated, retained for compatibility pending a full import/deep-link migration audit.
- RUN578 source lineage and Phase 1 status are recorded in `docs/CURRENT_BUILD_CONTEXT.md`; detailed findings and remaining work are in `docs/phase2/RUN578-PHASE1-FOUNDATION-AUDIT.md`.

**Not complete:** exhaustive mounted route/overlay/admin/public-route mapping; screen-to-provider/domain/API/RPC/table/storage/event/worker tracing; service registry audit; component duplication and CSS specificity migration; baseline visual/performance snapshots; browser/device validation; full Node 24.15.x typecheck, lint and production build. No database or remote deployment action is authorized by this increment.
