# RUN585 — Complete Dependency, Component and Design-System Audit

**Package:** `gh-connect@${pkg.version}`  
**Parent:** RUN584 review candidate  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** Phase 1 review candidate; static source audit, not runtime certification.

## Executive summary

- sourceFiles: **2322**
- appRouteEntrypoints: **357**
- pageFiles: **14**
- apiRouteHandlers: **337**
- componentFiles: **241**
- cssFiles: **18**
- localImportEdges: **4016**
- unresolvedLocalImports: **0**
- cyclicComponents: **0**
- typeCoupledComponents: **1**
- clientToServerSuspectImports: **0**
- dynamicImportExpressions: **1**
- designTokenSourcePresent: **true**
- foundationPrimitiveExports: **10**
- componentExportSymbols: **381**
- duplicateSelectorGroups: **43**
- designTokenCssVariables: **80**

This audit expands beyond the ten mounted screen roots in RUN581. It inventories all source files in the selected application, component, domain, hook, provider, context, worker and script roots; resolves relative and configured TypeScript alias imports; records unresolved local edges; and computes strongly connected import components. It also profiles every discovered CSS file for selector volume, `!important`, literal styling values and foundation scoping.

## Source topology

| Area | Files |
|---|---:|
| `app/admin` | 2 |
| `app/api` | 337 |
| `app/curation-studio` | 1 |
| `app/error.tsx` | 1 |
| `app/field` | 3 |
| `app/gh-design-system.css` | 1 |
| `app/gh-executive-premium.css` | 1 |
| `app/gh-experience-atlas-run681.css` | 1 |
| `app/gh-experience-elite-run677.css` | 1 |
| `app/gh-experience-polish.css` | 1 |
| `app/gh-immersive-experience-run725.css` | 1 |
| `app/gh-mainnet-experience-run684.css` | 1 |
| `app/gh-premium-overhaul.css` | 1 |
| `app/gh-premium-system-v3.css` | 1 |
| `app/gh-product-experience-v2.css` | 1 |
| `app/gh-product-wide-first-wave-run721.css` | 1 |
| `app/gh-screen-refinement-run723.css` | 1 |
| `app/gh-signature-stripes-run720.css` | 1 |
| `app/gh-success-moment.css` | 1 |
| `app/gh-unified-liquid-experience-run722.css` | 1 |
| `app/gh-wallet-premium.css` | 1 |
| `app/gh-world-class-run685.css` | 1 |
| `app/global-error.tsx` | 1 |
| `app/globals.css` | 1 |
| `app/join` | 1 |
| `app/layout.tsx` | 1 |
| `app/loading.tsx` | 1 |
| `app/not-found.tsx` | 1 |
| `app/page.tsx` | 1 |
| `app/portal-setup` | 1 |
| `app/privacy` | 1 |
| `app/productivity` | 1 |
| `app/r` | 1 |
| `app/robots.ts` | 1 |
| `app/share` | 1 |
| `app/signin` | 1 |
| `app/sitemap.ts` | 1 |
| `app/support` | 1 |
| `app/terms` | 1 |
| `components/app-wrapper.tsx` | 1 |
| `components/auth` | 1 |
| `components/auth-loading-screen.tsx` | 1 |
| `components/field` | 6 |
| `components/ghc` | 230 |
| `components/legal-page.tsx` | 1 |
| `components/theme-provider.tsx` | 1 |
| `contexts/domains` | 7 |
| `contexts/ghc-context-hooks.ts` | 1 |
| `contexts/ghc-context.tsx` | 1 |
| `contexts/identity-context.tsx` | 1 |
| `contexts/pi-auth-context.tsx` | 1 |
| `contexts/regional-context.tsx` | 1 |
| `contexts/session-lock-context.tsx` | 1 |
| `features/auth` | 1 |
| `features/communities` | 1 |
| `features/connections` | 1 |
| `features/discovery` | 1 |
| `features/feed` | 1 |
| `features/ghc` | 1 |
| `features/identity` | 1 |
| `features/index.ts` | 1 |
| `features/marketplace` | 3 |
| `features/matching` | 1 |
| `features/membership` | 1 |
| `features/messaging` | 1 |
| `features/notifications` | 1 |
| `features/orders` | 1 |
| `features/payments` | 1 |
| `features/pi-payments` | 1 |
| `features/profile` | 2 |
| `features/rewards` | 1 |
| `features/wallet` | 17 |
| `hooks/index.ts` | 1 |
| `hooks/use-account-filter-state.ts` | 1 |
| `hooks/use-dialog-a11y.ts` | 1 |
| `hooks/use-ghc-domains.ts` | 1 |
| `hooks/use-live-now.ts` | 1 |
| `hooks/use-section-refresh.ts` | 1 |
| `hooks/usePermissions.ts` | 1 |
| `lib/accessibility.ts` | 1 |
| `lib/action-language.ts` | 1 |
| `lib/active-upgrades` | 12 |
| `lib/ads` | 1 |
| `lib/age-utils.ts` | 1 |
| `lib/analytics-service.ts` | 1 |
| `lib/analytics.ts` | 1 |
| `lib/api.ts` | 1 |
| `lib/app-release.ts` | 1 |
| `lib/architecture` | 4 |
| `lib/asset-separation.ts` | 1 |
| `lib/auth` | 5 |
| `lib/auth-rate-limiter.ts` | 1 |
| `lib/avatar.ts` | 1 |
| `lib/backend` | 4 |
| `lib/backup-recovery.ts` | 1 |
| `lib/block-enforcement.ts` | 1 |
| `lib/calls` | 6 |
| `lib/client` | 8 |
| `lib/client-rate-limit.ts` | 1 |
| `lib/comment-features-engine.ts` | 1 |
| `lib/comment-thread-utils.ts` | 1 |
| `lib/commerce` | 2 |
| `lib/community` | 6 |
| `lib/community-features-engine.ts` | 1 |
| `lib/community-features.ts` | 1 |
| `lib/compliance` | 2 |
| `lib/composer` | 1 |
| `lib/connection-intents.ts` | 1 |
| `lib/content-reward` | 1 |
| `lib/contracts` | 2 |
| `lib/conversation-engine.ts` | 1 |
| `lib/creator` | 1 |
| `lib/csrf-protection.ts` | 1 |
| `lib/curation` | 1 |
| `lib/data-consistency.ts` | 1 |
| `lib/demo-data-policy.ts` | 1 |
| `lib/design-system` | 1 |
| `lib/design-system.ts` | 1 |
| `lib/discovery` | 4 |
| `lib/discovery-continents.ts` | 1 |
| `lib/discovery-features-engine.ts` | 1 |
| `lib/discovery-mode.ts` | 1 |
| `lib/discovery-outcome.ts` | 1 |
| `lib/discovery-ranking.ts` | 1 |
| `lib/discovery-search-utils.ts` | 1 |
| `lib/domains` | 113 |
| `lib/e2e` | 1 |
| `lib/economy` | 2 |
| `lib/economy-client-events.ts` | 1 |
| `lib/economy-next-action.ts` | 1 |
| `lib/ecosystem` | 3 |
| `lib/engagement` | 3 |
| `lib/error-boundary.tsx` | 1 |
| `lib/error-recovery.ts` | 1 |
| `lib/experience-quality.ts` | 1 |
| `lib/feed` | 2 |
| `lib/feed-profile-experience.ts` | 1 |
| `lib/feed-ranking-engine.ts` | 1 |
| `lib/filtering` | 3 |
| `lib/geography` | 7 |
| `lib/gh-pay` | 5 |
| `lib/ghc-app-events.ts` | 1 |
| `lib/ghc-data.ts` | 1 |
| `lib/ghc-types.ts` | 1 |
| `lib/group-recommendation-engine.ts` | 1 |
| `lib/home-cross-feature.ts` | 1 |
| `lib/home-journey.ts` | 1 |
| `lib/home-outcome-quality.ts` | 1 |
| `lib/home-personalization.ts` | 1 |
| `lib/home-priority-groups.ts` | 1 |
| `lib/home-results.ts` | 1 |
| `lib/i18n` | 9 |
| `lib/identity` | 3 |
| `lib/incoming-funds.ts` | 1 |
| `lib/index.ts` | 1 |
| `lib/integrity` | 1 |
| `lib/legal` | 4 |
| `lib/link-preview-service.ts` | 1 |
| `lib/local-pi-sdk.ts` | 1 |
| `lib/local-profiles.ts` | 1 |
| `lib/marketplace` | 24 |
| `lib/media` | 11 |
| `lib/media-pipeline.ts` | 1 |
| `lib/media-validation.ts` | 1 |
| `lib/membership-entitlement-catalog.ts` | 1 |
| `lib/membership-pricing.ts` | 1 |
| `lib/message-features-engine.ts` | 1 |
| `lib/message-state-manager.ts` | 1 |
| `lib/messaging` | 10 |
| `lib/migration-compat.ts` | 1 |
| `lib/missions` | 1 |
| `lib/mobile-performance.ts` | 1 |
| `lib/mute-restrict-policy.ts` | 1 |
| `lib/navigation` | 6 |
| `lib/network-resilience.ts` | 1 |
| `lib/notification-actions.ts` | 1 |
| `lib/notification-center.ts` | 1 |
| `lib/notification-channels.ts` | 1 |
| `lib/notification-delivery.ts` | 1 |
| `lib/notification-history.ts` | 1 |
| `lib/notification-priority.ts` | 1 |
| `lib/notification-push-client.ts` | 1 |
| `lib/notification-push-contract.ts` | 1 |
| `lib/notification-source-health.ts` | 1 |
| `lib/notification-targets.ts` | 1 |
| `lib/notifications.ts` | 1 |
| `lib/offline` | 2 |
| `lib/offline.ts` | 1 |
| `lib/onboarding-local.ts` | 1 |
| `lib/ownership.ts` | 1 |
| `lib/payments` | 3 |
| `lib/performance-budgets.ts` | 1 |
| `lib/performance.ts` | 1 |
| `lib/permission-engine.ts` | 1 |
| `lib/pi-commerce.ts` | 1 |
| `lib/pi-env.ts` | 1 |
| `lib/pi-frame-classification.ts` | 1 |
| `lib/pi-incomplete-payment.ts` | 1 |
| `lib/pi-local-storage.ts` | 1 |
| `lib/pi-native.ts` | 1 |
| `lib/pi-oauth-client.ts` | 1 |
| `lib/pi-payment-errors.ts` | 1 |
| `lib/pi-payment.ts` | 1 |
| `lib/pi-runtime.ts` | 1 |
| `lib/pi-sdk-early-loader.ts` | 1 |
| `lib/pi-staking.ts` | 1 |
| `lib/pi-u2a-payment.ts` | 1 |
| `lib/pi.ts` | 1 |
| `lib/platform` | 1 |
| `lib/post-actions-engine.ts` | 1 |
| `lib/post-comment-engine.ts` | 1 |
| `lib/post-comment-enhancements.ts` | 1 |
| `lib/post-comment-system-complete.tsx` | 1 |
| `lib/post-comment-unified-complete.ts` | 1 |
| `lib/post-comment-unified.ts` | 1 |
| `lib/post-validation.tsx` | 1 |
| `lib/premium-service-catalog.ts` | 1 |
| `lib/presence` | 1 |
| `lib/privacy-controls.ts` | 1 |
| `lib/privacy-health.ts` | 1 |
| `lib/product` | 1 |
| `lib/profile` | 5 |
| `lib/profile-enhancements.ts` | 1 |
| `lib/qr-lite.ts` | 1 |
| `lib/rate-limiter.ts` | 1 |
| `lib/realtime` | 8 |
| `lib/referral` | 2 |
| `lib/regional-context.ts` | 1 |
| `lib/regression-guards.ts` | 1 |
| `lib/relationship-outcomes.ts` | 1 |
| `lib/reputation` | 1 |
| `lib/research` | 2 |
| `lib/responsive.ts` | 1 |
| `lib/rewards` | 3 |
| `lib/risk` | 1 |
| `lib/routing` | 1 |
| `lib/safe-data.ts` | 1 |
| `lib/sanitizer.ts` | 1 |
| `lib/sdklite-types.ts` | 1 |
| `lib/search` | 1 |
| `lib/search-utils.ts` | 1 |
| `lib/secure-id.ts` | 1 |
| `lib/security` | 1 |
| `lib/server` | 178 |
| `lib/session-security.ts` | 1 |
| `lib/settings-persistence.ts` | 1 |
| `lib/settings-search.ts` | 1 |
| `lib/share-service.ts` | 1 |
| `lib/share-types.ts` | 1 |
| `lib/site-url.ts` | 1 |
| `lib/smart-notifications.ts` | 1 |
| `lib/social` | 18 |
| `lib/social-economy` | 1 |
| `lib/social-graph-relations.ts` | 1 |
| `lib/social-graph-store.ts` | 1 |
| `lib/social-graph.ts` | 1 |
| `lib/success-moment.ts` | 1 |
| `lib/system-config.ts` | 1 |
| `lib/theme` | 1 |
| `lib/transactions.ts` | 1 |
| `lib/transient-ui.ts` | 1 |
| `lib/trust` | 1 |
| `lib/ui` | 8 |
| `lib/unified-attention.ts` | 1 |
| `lib/unified-messaging-engine.ts` | 1 |
| `lib/use-scroll-header.ts` | 1 |
| `lib/user-facing-error.ts` | 1 |
| `lib/utils.ts` | 1 |
| `lib/ux` | 3 |
| `lib/ux-constants.ts` | 1 |
| `lib/validation.ts` | 1 |
| `lib/wallet` | 8 |
| `lib/web-vitals-collector.ts` | 1 |
| `lib/workflow-experience.ts` | 1 |
| `lib/workflow-paths.ts` | 1 |
| `scripts/apply-run679-dependency-remediation.mjs` | 1 |
| `scripts/audit-migration-structure.mjs` | 1 |
| `scripts/audit-phase3-architecture-boundaries.mjs` | 1 |
| `scripts/audit-run434-phase3-authority-boundaries.mjs` | 1 |
| `scripts/audit-supabase-storage.mjs` | 1 |
| `scripts/capture-phase2-responsive-screenshots.mjs` | 1 |
| `scripts/check-0_229-community-results.mjs` | 1 |
| `scripts/check-50-essential-upgrades.mjs` | 1 |
| `scripts/check-a2u-earnings-roadmap.mjs` | 1 |
| `scripts/check-active-module-filter-panels.mjs` | 1 |
| `scripts/check-api-csrf-contract.mjs` | 1 |
| `scripts/check-api-upstream-timeouts.mjs` | 1 |
| `scripts/check-bounded-json-imports.mjs` | 1 |
| `scripts/check-build-blocker-repairs.mjs` | 1 |
| `scripts/check-build-type-regressions.mjs` | 1 |
| `scripts/check-cashback-quarterly-0_5pct.mjs` | 1 |
| `scripts/check-charity-impact-release-gate.mjs` | 1 |
| `scripts/check-clean-migrations.mjs` | 1 |
| `scripts/check-community-global-standard.mjs` | 1 |
| `scripts/check-community-idempotency-contract.mjs` | 1 |
| `scripts/check-creator-media-preview-phase14.mjs` | 1 |
| `scripts/check-creator-tools-safety.mjs` | 1 |
| `scripts/check-curation-intelligence-readiness.mjs` | 1 |
| `scripts/check-curation-intelligence-refresh-recovery.mjs` | 1 |
| `scripts/check-daily-reward-ux.mjs` | 1 |
| `scripts/check-database-contract-source.mjs` | 1 |
| `scripts/check-database-rls-coverage.mjs` | 1 |
| `scripts/check-deliberate-post-voting.mjs` | 1 |
| `scripts/check-dependency-lock-integrity.mjs` | 1 |
| `scripts/check-dependency-security-policy.mjs` | 1 |
| `scripts/check-doc-hygiene.mjs` | 1 |
| `scripts/check-documentation-archive-index.mjs` | 1 |
| `scripts/check-domain-mutation-route-owners.mjs` | 1 |
| `scripts/check-ecosystem-ten-upgrade-coverage.mjs` | 1 |
| `scripts/check-ecosystem-thirty-upgrade-coverage.mjs` | 1 |
| `scripts/check-events-discovery-release-gate.mjs` | 1 |
| `scripts/check-feed-experience-phase15.mjs` | 1 |
| `scripts/check-feed-keyset-ordering-0.330.48.mjs` | 1 |
| `scripts/check-field-research-foundation.mjs` | 1 |
| `scripts/check-followup-build-errors.mjs` | 1 |
| `scripts/check-followup-vercel-errors.mjs` | 1 |
| `scripts/check-frontend-button-semantics.mjs` | 1 |
| `scripts/check-generic-rate-limiter-bound.mjs` | 1 |
| `scripts/check-github-195-lint-remediation.mjs` | 1 |
| `scripts/check-global-accessibility-phase10.mjs` | 1 |
| `scripts/check-global-experience-translations.mjs` | 1 |
| `scripts/check-global-i18n-engine.mjs` | 1 |
| `scripts/check-global-language-foundation.mjs` | 1 |
| `scripts/check-global-locale-formatting.mjs` | 1 |
| `scripts/check-global-locale-integration-phase12.mjs` | 1 |
| `scripts/check-global-product-translations.mjs` | 1 |
| `scripts/check-global-rtl-accessibility.mjs` | 1 |
| `scripts/check-global-shell-translations.mjs` | 1 |
| `scripts/check-global-social-translations.mjs` | 1 |
| `scripts/check-global-workflow-translations.mjs` | 1 |
| `scripts/check-governance-moderation-log-input.mjs` | 1 |
| `scripts/check-high-risk-20-upgrades-0.338.17.mjs` | 1 |
| `scripts/check-independent-marketplace-community-audit.mjs` | 1 |
| `scripts/check-jsx-duplicate-props.mjs` | 1 |
| `scripts/check-jsx-safety.mjs` | 1 |
| `scripts/check-maintenance-0.286.mjs` | 1 |
| `scripts/check-maintenance-gapfill-20.mjs` | 1 |
| `scripts/check-marketplace-cart-upgrade.mjs` | 1 |
| `scripts/check-marketplace-revenue-reconciliation.mjs` | 1 |
| `scripts/check-massive-search-upgrade.mjs` | 1 |
| `scripts/check-media-api-hardening.mjs` | 1 |
| `scripts/check-media-asset-immutability.mjs` | 1 |
| `scripts/check-media-evidence-engine.mjs` | 1 |
| `scripts/check-media-upload-finalize-identity.mjs` | 1 |
| `scripts/check-media-upload-session-immutability.mjs` | 1 |
| `scripts/check-message-hydration-media-contract.mjs` | 1 |
| `scripts/check-messaging-bounded-json.mjs` | 1 |
| `scripts/check-migration-release-readiness.mjs` | 1 |
| `scripts/check-migration-source-manifest.mjs` | 1 |
| `scripts/check-next-project-root.mjs` | 1 |
| `scripts/check-no-merge-conflict-markers.mjs` | 1 |
| `scripts/check-node-runtime.mjs` | 1 |
| `scripts/check-notification-center-contract.mjs` | 1 |
| `scripts/check-notification-list-createdat-order.mjs` | 1 |
| `scripts/check-notification-rpc-privileges.mjs` | 1 |
| `scripts/check-notifications-filters-ux.mjs` | 1 |
| `scripts/check-pass10-quality.mjs` | 1 |
| `scripts/check-pass11-journey.mjs` | 1 |
| `scripts/check-pass12-experience.mjs` | 1 |
| `scripts/check-pass13-resilience.mjs` | 1 |
| `scripts/check-pass14-product-design.mjs` | 1 |
| `scripts/check-pass15-intelligent-action.mjs` | 1 |
| `scripts/check-pass16-social-loop.mjs` | 1 |
| `scripts/check-pass17-relationship-intelligence.mjs` | 1 |
| `scripts/check-pass18-profile-identity.mjs` | 1 |
| `scripts/check-pass19-marketplace-outcomes.mjs` | 1 |
| `scripts/check-pass20-economy-outcomes.mjs` | 1 |
| `scripts/check-pass21-discovery-intelligence.mjs` | 1 |
| `scripts/check-pass22-community-outcomes.mjs` | 1 |
| `scripts/check-pass23-attention-intelligence.mjs` | 1 |
| `scripts/check-pass24-journey-orchestration.mjs` | 1 |
| `scripts/check-pass25-outcome-home.mjs` | 1 |
| `scripts/check-pass26-personalized-home.mjs` | 1 |
| `scripts/check-pass27-cross-feature-experience.mjs` | 1 |
| `scripts/check-pass28-trusted-outcomes.mjs` | 1 |
| `scripts/check-pass29-outcome-quality.mjs` | 1 |
| `scripts/check-pass30-experience-quality.mjs` | 1 |
| `scripts/check-pass31-workflow-experience.mjs` | 1 |
| `scripts/check-pass32-action-clarity.mjs` | 1 |
| `scripts/check-pass33-journey-guidance.mjs` | 1 |
| `scripts/check-pass34-personal-priorities.mjs` | 1 |
| `scripts/check-pass35-settings-discovery.mjs` | 1 |
| `scripts/check-pass36-system-integrity.mjs` | 1 |
| `scripts/check-pass37-architecture-decomposition.mjs` | 1 |
| `scripts/check-pass38-data-contracts.mjs` | 1 |
| `scripts/check-pass39-independent-hydration.mjs` | 1 |
| `scripts/check-pass40-feed-reconciliation.mjs` | 1 |
| `scripts/check-pass41-marketplace-resilience.mjs` | 1 |
| `scripts/check-pass42-marketplace-domain-boundary.mjs` | 1 |
| `scripts/check-pass43-domain-session-bridges.mjs` | 1 |
| `scripts/check-pass44-durable-abuse-controls.mjs` | 1 |
| `scripts/check-pass45-security-retention.mjs` | 1 |
| `scripts/check-pass46-experience-and-fail-closed.mjs` | 1 |
| `scripts/check-pass47-experience-cohesion.mjs` | 1 |
| `scripts/check-pass48-accessible-navigation.mjs` | 1 |
| `scripts/check-payment-intent-hardening.mjs` | 1 |
| `scripts/check-payment-retry-ux.mjs` | 1 |
| `scripts/check-performance-ux-0.338.18.mjs` | 1 |
| `scripts/check-phase-1-6-hardening.mjs` | 1 |
| `scripts/check-phase-a-daily-claim-ux.mjs` | 1 |
| `scripts/check-phase-b-marketplace-commerce.mjs` | 1 |
| `scripts/check-phase-c-marketplace-trust.mjs` | 1 |
| `scripts/check-phase-d-communities-product.mjs` | 1 |
| `scripts/check-phase-e-ecosystem-polish.mjs` | 1 |
| `scripts/check-phase-f-production-proof.mjs` | 1 |
| `scripts/check-phase-post-curation-production.mjs` | 1 |
| `scripts/check-phase-withdrawal-single-entrypoint.mjs` | 1 |
| `scripts/check-phase1-10-upgrade-pack.mjs` | 1 |
| `scripts/check-phase1-12-audit-ux.mjs` | 1 |
| `scripts/check-phase1-12-consolidation.mjs` | 1 |
| `scripts/check-phase1-12-cross-system-hardening.mjs` | 1 |
| `scripts/check-phase1-12-engagement-reliability.mjs` | 1 |
| `scripts/check-phase1-12-hardening-upgrade.mjs` | 1 |
| `scripts/check-phase1-12-request-boundary-expansion.mjs` | 1 |
| `scripts/check-phase1-12-request-boundary-followup.mjs` | 1 |
| `scripts/check-phase1-12-systematic-upgrade.mjs` | 1 |
| `scripts/check-phase1-architecture-foundation.mjs` | 1 |
| `scripts/check-phase1-deep-completion-20261106.mjs` | 1 |
| `scripts/check-phase1-feed-completion-20261107.mjs` | 1 |
| `scripts/check-phase1-feed-product-transformation-20261107.mjs` | 1 |
| `scripts/check-phase1-marketplace-trust-speed.mjs` | 1 |
| `scripts/check-phase1-outbox-contract.mjs` | 1 |
| `scripts/check-phase1-platform-foundation.mjs` | 1 |
| `scripts/check-phase1-registration-topup.mjs` | 1 |
| `scripts/check-phase1-social-foundation.mjs` | 1 |
| `scripts/check-phase1-strategic-foundations.mjs` | 1 |
| `scripts/check-phase1-trust-breakers-media-2026-11-04.mjs` | 1 |
| `scripts/check-phase1-truth-honesty.mjs` | 1 |
| `scripts/check-phase1-unified-post-architecture.mjs` | 1 |
| `scripts/check-phase10-filtering.mjs` | 1 |
| `scripts/check-phase10-marketplace-integrity.mjs` | 1 |
| `scripts/check-phase10-navigation-media.mjs` | 1 |
| `scripts/check-phase10-platform-acceptance.mjs` | 1 |
| `scripts/check-phase10-release-closure.mjs` | 1 |
| `scripts/check-phase10-resilience.mjs` | 1 |
| `scripts/check-phase10-settings-performance.mjs` | 1 |
| `scripts/check-phase10-testnet-release-gate.mjs` | 1 |
| `scripts/check-phase102-filter-contract.mjs` | 1 |
| `scripts/check-phase11-cross-feature-reconcile.mjs` | 1 |
| `scripts/check-phase11-notification-transformation.mjs` | 1 |
| `scripts/check-phase11-wallet-cross-feature-reconciliation.mjs` | 1 |
| `scripts/check-phase1121-notification-actions.mjs` | 1 |
| `scripts/check-phase1122-delivery-architecture.mjs` | 1 |
| `scripts/check-phase1123-notification-preferences.mjs` | 1 |
| `scripts/check-phase1124-remote-push-architecture.mjs` | 1 |
| `scripts/check-phase1125-push-secrets.mjs` | 1 |
| `scripts/check-phase12-earnings-final-gate.mjs` | 1 |
| `scripts/check-phase12-final-release-readiness.mjs` | 1 |
| `scripts/check-phase12-pi-transaction-details.mjs` | 1 |
| `scripts/check-phase13-unified-transaction-records.mjs` | 1 |
| `scripts/check-phase14-reconciliation-efficiency.mjs` | 1 |
| `scripts/check-phase15-payment-recovery.mjs` | 1 |
| `scripts/check-phase16-payment-timeline.mjs` | 1 |
| `scripts/check-phase17-ci-governance.mjs` | 1 |
| `scripts/check-phase18-account-privacy-media.mjs` | 1 |
| `scripts/check-phase18-marketplace-payment-binding.mjs` | 1 |
| `scripts/check-phase19-creator-commerce-integrity.mjs` | 1 |
| `scripts/check-phase19-marketplace-rpc-transport.mjs` | 1 |
| `scripts/check-phase2-account-switch-engagement.mjs` | 1 |
| `scripts/check-phase2-admin-body-and-secret-hardening.mjs` | 1 |
| `scripts/check-phase2-architecture-decomposition.mjs` | 1 |
| `scripts/check-phase2-architecture-identity-2026-11-04.mjs` | 1 |
| `scripts/check-phase2-atomic-election-tally.mjs` | 1 |
| `scripts/check-phase2-canonical-identity.mjs` | 1 |
| `scripts/check-phase2-closeout-attachments-design.mjs` | 1 |
| `scripts/check-phase2-commerce-cart.mjs` | 1 |
| `scripts/check-phase2-creator-drafts.mjs` | 1 |
| `scripts/check-phase2-database-integrity-closeout.mjs` | 1 |
| `scripts/check-phase2-design-system-adaptive-shell.mjs` | 1 |
| `scripts/check-phase2-dual-asset-wallet.mjs` | 1 |
| `scripts/check-phase2-durable-rate-limit-fail-closed.mjs` | 1 |
| `scripts/check-phase2-economy-database-boundaries.mjs` | 1 |
| `scripts/check-phase2-economy-rpc-timeouts.mjs` | 1 |
| `scripts/check-phase2-exam-and-election-workflows.mjs` | 1 |
| `scripts/check-phase2-feed-controls-performance.mjs` | 1 |
| `scripts/check-phase2-feed-safety-controls.mjs` | 1 |
| `scripts/check-phase2-field-intake-hardening.mjs` | 1 |
| `scripts/check-phase2-financial-body-bounds.mjs` | 1 |
| `scripts/check-phase2-marketplace-discovery-seller.mjs` | 1 |
| `scripts/check-phase2-mutating-rate-limits.mjs` | 1 |
| `scripts/check-phase2-operator-readiness-withdrawal-bounds.mjs` | 1 |
| `scripts/check-phase2-payment-body-bounds.mjs` | 1 |
| `scripts/check-phase2-privileged-review-hardening.mjs` | 1 |
| `scripts/check-phase2-reaction-aggregate-bounds.mjs` | 1 |
| `scripts/check-phase2-research-integrity-hardening.mjs` | 1 |
| `scripts/check-phase2-research-membership-api.mjs` | 1 |
| `scripts/check-phase2-reward-contract.mjs` | 1 |
| `scripts/check-phase2-reward-operator-hardening.mjs` | 1 |
| `scripts/check-phase2-social-engagement-hardening.mjs` | 1 |
| `scripts/check-phase2-social-polish-discover-2026-11-04.mjs` | 1 |
| `scripts/check-phase2-social-reaction-feedback.mjs` | 1 |
| `scripts/check-phase2-spend-rpc-contract.mjs` | 1 |
| `scripts/check-phase2-stories-premium-upgrade.mjs` | 1 |
| `scripts/check-phase2-system-status-operator-only.mjs` | 1 |
| `scripts/check-phase2-transfer-request-idempotency-intent.mjs` | 1 |
| `scripts/check-phase2-transfer-request-rpc-acl.mjs` | 1 |
| `scripts/check-phase2-transfer-rpc-boundary.mjs` | 1 |
| `scripts/check-phase2-transfer-streaming-boundary.mjs` | 1 |
| `scripts/check-phase2-transfer-timeout-response.mjs` | 1 |
| `scripts/check-phase2-visual-cohesion.mjs` | 1 |
| `scripts/check-phase2-wallet-authorization.mjs` | 1 |
| `scripts/check-phase2-wallet-completion-20261107.mjs` | 1 |
| `scripts/check-phase2-wallet-hardening-followup.mjs` | 1 |
| `scripts/check-phase2-wallet-product-transformation-20261107.mjs` | 1 |
| `scripts/check-phase2-wallet-transfer-integrity.mjs` | 1 |
| `scripts/check-phase2-withdrawal-streaming-boundary.mjs` | 1 |
| `scripts/check-phase20-net-proceeds.mjs` | 1 |
| `scripts/check-phase20-payout-durable-limits.mjs` | 1 |
| `scripts/check-phase21-marketplace-event-journal.mjs` | 1 |
| `scripts/check-phase21-private-surface-durable-controls.mjs` | 1 |
| `scripts/check-phase22-marketplace-adjustments.mjs` | 1 |
| `scripts/check-phase22-marketplace-atomic-transitions.mjs` | 1 |
| `scripts/check-phase23-migration-integrity.mjs` | 1 |
| `scripts/check-phase23-treasury-community-reconciliation.mjs` | 1 |
| `scripts/check-phase24-financial-exception-detail.mjs` | 1 |
| `scripts/check-phase24-release-review.mjs` | 1 |
| `scripts/check-phase25-operational-workflows.mjs` | 1 |
| `scripts/check-phase25-premium-ui.mjs` | 1 |
| `scripts/check-phase26-operational-execution.mjs` | 1 |
| `scripts/check-phase26-wallet-ledger-resilience.mjs` | 1 |
| `scripts/check-phase27-scroll-immersion-curation.mjs` | 1 |
| `scripts/check-phase28-wallet-consent-flow.mjs` | 1 |
| `scripts/check-phase3-actions-pinning.mjs` | 1 |
| `scripts/check-phase3-architecture-boundaries.mjs` | 1 |
| `scripts/check-phase3-communities-membership-shell-2026-11-04.mjs` | 1 |
| `scripts/check-phase3-community-poll-accessibility.mjs` | 1 |
| `scripts/check-phase3-creator-draft-recovery.mjs` | 1 |
| `scripts/check-phase3-creator-media-hardening.mjs` | 1 |
| `scripts/check-phase3-database-recovery.mjs` | 1 |
| `scripts/check-phase3-durable-media-url.mjs` | 1 |
| `scripts/check-phase3-finance-commerce-2026-11-04.mjs` | 1 |
| `scripts/check-phase3-marketplace-premium.mjs` | 1 |
| `scripts/check-phase3-marketplace-saved-addresses.mjs` | 1 |
| `scripts/check-phase3-marketplace-search-quality.mjs` | 1 |
| `scripts/check-phase3-messaging-idempotency.mjs` | 1 |
| `scripts/check-phase3-performance-rum.mjs` | 1 |
| `scripts/check-phase3-pi-claim-buttons.mjs` | 1 |
| `scripts/check-phase3-post-engagement-counts.mjs` | 1 |
| `scripts/check-phase3-profile-dashboard.mjs` | 1 |
| `scripts/check-phase3-profile-identity.mjs` | 1 |
| `scripts/check-phase3-restore-catalog-gate.mjs` | 1 |
| `scripts/check-phase3-rewards-achievement-account-isolation.mjs` | 1 |
| `scripts/check-phase3-rewards-membership-request-guards.mjs` | 1 |
| `scripts/check-phase3-supply-chain.mjs` | 1 |
| `scripts/check-phase3-unified-earnings-ledger.mjs` | 1 |
| `scripts/check-phase3-upload-cancellation-identity.mjs` | 1 |
| `scripts/check-phase3-upload-recovery-reliability.mjs` | 1 |
| `scripts/check-phase3-wallet-rewards-membership-closeout.mjs` | 1 |
| `scripts/check-phase3-wallet-rewards-separation.mjs` | 1 |
| `scripts/check-phase30-cross-surface-reliability.mjs` | 1 |
| `scripts/check-phase31-floating-header-settlement.mjs` | 1 |
| `scripts/check-phase4-community-completion.mjs` | 1 |
| `scripts/check-phase4-community-post-pagination.mjs` | 1 |
| `scripts/check-phase4-discover-communities.mjs` | 1 |
| `scripts/check-phase4-feed-composer-stories-shell-2026-11-04.mjs` | 1 |
| `scripts/check-phase4-identity-authentication.mjs` | 1 |
| `scripts/check-phase4-identity-community-messaging.mjs` | 1 |
| `scripts/check-phase4-identity-integration.mjs` | 1 |
| `scripts/check-phase4-marketplace-cart.mjs` | 1 |
| `scripts/check-phase4-pi-earnings-execution-worker.mjs` | 1 |
| `scripts/check-phase4-pi-earnings-request-lifecycle.mjs` | 1 |
| `scripts/check-phase4-pi-earnings-settlement-recovery.mjs` | 1 |
| `scripts/check-phase4-pi-withdraw-kyc.mjs` | 1 |
| `scripts/check-phase4-pi-withdrawal-boundary.mjs` | 1 |
| `scripts/check-phase4-product-experience-2026-11-04.mjs` | 1 |
| `scripts/check-phase4-profile-identity-snapshot.mjs` | 1 |
| `scripts/check-phase4-receipt-fencing.mjs` | 1 |
| `scripts/check-phase4-recovery-release-gate.mjs` | 1 |
| `scripts/check-phase4-reward-adapters.mjs` | 1 |
| `scripts/check-phase4-social-community-boundaries.mjs` | 1 |
| `scripts/check-phase4-supabase-client.mjs` | 1 |
| `scripts/check-phase5-cashback-attribution.mjs` | 1 |
| `scripts/check-phase5-design-system.mjs` | 1 |
| `scripts/check-phase5-feed-preferences.mjs` | 1 |
| `scripts/check-phase5-feed-quality.mjs` | 1 |
| `scripts/check-phase5-messages-notifications.mjs` | 1 |
| `scripts/check-phase5-product-ux-release-gate-2026-11-04.mjs` | 1 |
| `scripts/check-phase5-production-readiness.mjs` | 1 |
| `scripts/check-phase5-release-readiness-2026-11-04.mjs` | 1 |
| `scripts/check-phase5-reliability.mjs` | 1 |
| `scripts/check-phase5-settings-account-switch-guard.mjs` | 1 |
| `scripts/check-phase5-shared-a2u-lane.mjs` | 1 |
| `scripts/check-phase5-shell-release-gate.mjs` | 1 |
| `scripts/check-phase5-wallet-release-gate.mjs` | 1 |
| `scripts/check-phase5b-video-gapfill.mjs` | 1 |
| `scripts/check-phase6-available-balances.mjs` | 1 |
| `scripts/check-phase6-communities-discovery.mjs` | 1 |
| `scripts/check-phase6-financial-reconciliation.mjs` | 1 |
| `scripts/check-phase6-integration-reliability.mjs` | 1 |
| `scripts/check-phase6-messaging-inbox.mjs` | 1 |
| `scripts/check-phase6-performance-accessibility.mjs` | 1 |
| `scripts/check-phase6-profile-performance.mjs` | 1 |
| `scripts/check-phase6-shell-navigation.mjs` | 1 |
| `scripts/check-phase6-withdrawal-fee.mjs` | 1 |
| `scripts/check-phase7-8-harmonization.mjs` | 1 |
| `scripts/check-phase7-a2u-orchestration.mjs` | 1 |
| `scripts/check-phase7-community-cache-isolation.mjs` | 1 |
| `scripts/check-phase7-governance-closeout.mjs` | 1 |
| `scripts/check-phase7-identity-showcase.mjs` | 1 |
| `scripts/check-phase7-marketplace-commerce.mjs` | 1 |
| `scripts/check-phase7-pi-identity-withdrawal.mjs` | 1 |
| `scripts/check-phase7-premium-profile-experience.mjs` | 1 |
| `scripts/check-phase7-runtime-hardening.mjs` | 1 |
| `scripts/check-phase7-social-experience.mjs` | 1 |
| `scripts/check-phase7-treasury-completion.mjs` | 1 |
| `scripts/check-phase7-treasury-operations.mjs` | 1 |
| `scripts/check-phase8-cross-domain-settlement.mjs` | 1 |
| `scripts/check-phase8-earnings-dashboard.mjs` | 1 |
| `scripts/check-phase8-profile-matching.mjs` | 1 |
| `scripts/check-phase8-rewards-entry.mjs` | 1 |
| `scripts/check-phase8-rewards-history.mjs` | 1 |
| `scripts/check-phase8-rewards-release-gate.mjs` | 1 |
| `scripts/check-phase8-trust-notification-results.mjs` | 1 |
| `scripts/check-phase8-verified-missions.mjs` | 1 |
| `scripts/check-phase8-wallet-history-foundation.mjs` | 1 |
| `scripts/check-phase9-charity-utility.mjs` | 1 |
| `scripts/check-phase9-marketplace-transformation.mjs` | 1 |
| `scripts/check-phase9-membership-consumer-audit.mjs` | 1 |
| `scripts/check-phase9-membership-experience.mjs` | 1 |
| `scripts/check-phase9-membership-foundation.mjs` | 1 |
| `scripts/check-phase9-membership-release-gate.mjs` | 1 |
| `scripts/check-phase9-membership-session-safety.mjs` | 1 |
| `scripts/check-phase9-opportunities-matching.mjs` | 1 |
| `scripts/check-phase9-pi-intent-security.mjs` | 1 |
| `scripts/check-phase9-settings-filters.mjs` | 1 |
| `scripts/check-phase9-wallet-transaction-integration.mjs` | 1 |
| `scripts/check-phase92-marketplace-seller-experience.mjs` | 1 |
| `scripts/check-phase93-marketplace-variants.mjs` | 1 |
| `scripts/check-phase94-marketplace-fulfilment.mjs` | 1 |
| `scripts/check-phaseA-premium-entitlements.mjs` | 1 |
| `scripts/check-phaseB-creator-export.mjs` | 1 |
| `scripts/check-phaseB-creator-research-premium.mjs` | 1 |
| `scripts/check-phaseB-openmind-usage-ledger.mjs` | 1 |
| `scripts/check-phaseD-communities-completion.mjs` | 1 |
| `scripts/check-phaseD-storage-completion.mjs` | 1 |
| `scripts/check-pi-cashback-a2u.mjs` | 1 |
| `scripts/check-pi-cashback-ledger.mjs` | 1 |
| `scripts/check-pi-cashback-period-grace.mjs` | 1 |
| `scripts/check-pi-cashback-statement.mjs` | 1 |
| `scripts/check-pi-withdraw-consent-identity-0.338.16.mjs` | 1 |
| `scripts/check-post-curation-dashboard.mjs` | 1 |
| `scripts/check-post-engagement-journey-phase17.mjs` | 1 |
| `scripts/check-post-interactions-phase16.mjs` | 1 |
| `scripts/check-priority10-messenger-community.mjs` | 1 |
| `scripts/check-priority10-phase1-closeout.mjs` | 1 |
| `scripts/check-priority10-phase1.mjs` | 1 |
| `scripts/check-priority3-rewards-deep-transformation.mjs` | 1 |
| `scripts/check-priority3-rewards-wallet-pin.mjs` | 1 |
| `scripts/check-priority4-membership-transformation.mjs` | 1 |
| `scripts/check-priority5-profile-transformation.mjs` | 1 |
| `scripts/check-priority6-settings-transformation.mjs` | 1 |
| `scripts/check-priority7-community-discovery.mjs` | 1 |
| `scripts/check-priority7-community-transformation.mjs` | 1 |
| `scripts/check-priority8-messaging-transformation.mjs` | 1 |
| `scripts/check-priority9-community-action-resilience.mjs` | 1 |
| `scripts/check-priority9-message-search.mjs` | 1 |
| `scripts/check-priority9-messaging-composer.mjs` | 1 |
| `scripts/check-privileged-reward-body-bounds.mjs` | 1 |
| `scripts/check-project-maintenance-150.mjs` | 1 |
| `scripts/check-project-truth.mjs` | 1 |
| `scripts/check-public-route-boundary.mjs` | 1 |
| `scripts/check-rate-limit-memory-bound.mjs` | 1 |
| `scripts/check-regional-context.mjs` | 1 |
| `scripts/check-registration-bonus.mjs` | 1 |
| `scripts/check-release-hygiene.mjs` | 1 |
| `scripts/check-repository-consistency.mjs` | 1 |
| `scripts/check-research-intelligence-foundation.mjs` | 1 |
| `scripts/check-residual-debt-hardening.mjs` | 1 |
| `scripts/check-run241-essentials.mjs` | 1 |
| `scripts/check-run245-account-hydration.mjs` | 1 |
| `scripts/check-run246-withdrawal-recovery-reliability.mjs` | 1 |
| `scripts/check-run247-build-diagnostics.mjs` | 1 |
| `scripts/check-run248-release-gate-runner.mjs` | 1 |
| `scripts/check-run249-wallet-recovery-build-guards.mjs` | 1 |
| `scripts/check-run250-identity-mapping-integrity.mjs` | 1 |
| `scripts/check-run251-security-definer-rpc-acl.mjs` | 1 |
| `scripts/check-run252-function-search-path.mjs` | 1 |
| `scripts/check-run253-duplicate-index-repair.mjs` | 1 |
| `scripts/check-run254-rls-policy-dedup.mjs` | 1 |
| `scripts/check-run255-fk-indexes.mjs` | 1 |
| `scripts/check-run256-earnings-a2u-review-queue.mjs` | 1 |
| `scripts/check-run257-marketplace-a2u-integration.mjs` | 1 |
| `scripts/check-run258-marketplace-order-list-rpc-hotfix.mjs` | 1 |
| `scripts/check-run260-pi-wallet-address-and-a2u-diagnostics.mjs` | 1 |
| `scripts/check-run261-a2u-ecosystem-qualification.mjs` | 1 |
| `scripts/check-run262-build-memory-budget.mjs` | 1 |
| `scripts/check-run263-essential-hardening.mjs` | 1 |
| `scripts/check-run266-social-post-experience.mjs` | 1 |
| `scripts/check-run267-header-wallet-auth.mjs` | 1 |
| `scripts/check-run269-client-table-write-acl.mjs` | 1 |
| `scripts/check-run270-community-integrity.mjs` | 1 |
| `scripts/check-run271-social-publishing-integrity.mjs` | 1 |
| `scripts/check-run272-feed-profile-integrity.mjs` | 1 |
| `scripts/check-run273-discovery-messaging-calls.mjs` | 1 |
| `scripts/check-run274-dm-discovery-deep.mjs` | 1 |
| `scripts/check-run275-domain-integrity-30.mjs` | 1 |
| `scripts/check-run276-live-withdraw-ux.mjs` | 1 |
| `scripts/check-run277-pi-auth-premium-30.mjs` | 1 |
| `scripts/check-run278-communications-upgrade.mjs` | 1 |
| `scripts/check-run278-release-reserved-premium-30.mjs` | 1 |
| `scripts/check-run282-active-module-maintenance.mjs` | 1 |
| `scripts/check-run283-active-module-upgrades.mjs` | 1 |
| `scripts/check-run284-discovery-privacy-fallback.mjs` | 1 |
| `scripts/check-run284-match-inbox-privacy.mjs` | 1 |
| `scripts/check-run284-message-write-single-owner.mjs` | 1 |
| `scripts/check-run285-durable-message-reactions.mjs` | 1 |
| `scripts/check-run287-app-shell-integrity.mjs` | 1 |
| `scripts/check-run288-type-safety.mjs` | 1 |
| `scripts/check-run289-notification-deep-links.mjs` | 1 |
| `scripts/check-run292-mobile-content-layout.mjs` | 1 |
| `scripts/check-run296-onboarding-registration.mjs` | 1 |
| `scripts/check-run297-stale-hold-reaper.mjs` | 1 |
| `scripts/check-run298-maintenance-30.mjs` | 1 |
| `scripts/check-run299-vercel-build-contract.mjs` | 1 |
| `scripts/check-run300-release-integrity.mjs` | 1 |
| `scripts/check-run301-release-gate-hardening.mjs` | 1 |
| `scripts/check-run302-pi-withdrawal-hardening.mjs` | 1 |
| `scripts/check-run303-filter-search-density.mjs` | 1 |
| `scripts/check-run304-filter-search-release.mjs` | 1 |
| `scripts/check-run305-quiet-premium-interface.mjs` | 1 |
| `scripts/check-run312-typescript-repair.mjs` | 1 |
| `scripts/check-run313-transaction-coordinator.mjs` | 1 |
| `scripts/check-run314-screen-experience.mjs` | 1 |
| `scripts/check-run315-ci-lint-fixes.mjs` | 1 |
| `scripts/check-run317-browser-safe-crypto.mjs` | 1 |
| `scripts/check-run318-pi-auth-reliability.mjs` | 1 |
| `scripts/check-run329-phase4-closeout-phase5-program.mjs` | 1 |
| `scripts/check-run330-phase5-gates-phase6-kickoff.mjs` | 1 |
| `scripts/check-run332-audit-remediation.mjs` | 1 |
| `scripts/check-run333-election-tally-ui.mjs` | 1 |
| `scripts/check-run333-testnet-security-reconciliation.mjs` | 1 |
| `scripts/check-run335-type-narrowing.mjs` | 1 |
| `scripts/check-run336-build-cleanup.mjs` | 1 |
| `scripts/check-run337-github-audit-recovery.mjs` | 1 |
| `scripts/check-run338-pi-auth-diagnostics.mjs` | 1 |
| `scripts/check-run339-auth-unblock.mjs` | 1 |
| `scripts/check-run341-identity-audit.mjs` | 1 |
| `scripts/check-run342-pi-auth-scope-isolation.mjs` | 1 |
| `scripts/check-run343-pi-auth-timeout.mjs` | 1 |
| `scripts/check-run344-pi-auth-diagnostics-ux.mjs` | 1 |
| `scripts/check-run350-economy-surfaces.mjs` | 1 |
| `scripts/check-run351-audit.mjs` | 1 |
| `scripts/check-run353-pi-auth-root-cause.mjs` | 1 |
| `scripts/check-run369-orders-barrel.mjs` | 1 |
| `scripts/check-run370-pi-auth-rejection-metadata.mjs` | 1 |
| `scripts/check-run372-identity-principal.mjs` | 1 |
| `scripts/check-run373-pi-sandbox-frame-classification.mjs` | 1 |
| `scripts/check-run374-pi-auth-field-evidence.mjs` | 1 |
| `scripts/check-run375-pi-sdk-early-load.mjs` | 1 |
| `scripts/check-run376-readiness-policy.mjs` | 1 |
| `scripts/check-run377-identity-session-acl.mjs` | 1 |
| `scripts/check-run379-pi-csp-auth-diagnostics.mjs` | 1 |
| `scripts/check-run383-identity-privacy-grants.mjs` | 1 |
| `scripts/check-run384-testnet-storage-and-migration-audit.mjs` | 1 |
| `scripts/check-run385-research-field-upgrade.mjs` | 1 |
| `scripts/check-run386-research-pagination-export.mjs` | 1 |
| `scripts/check-run387-research-analytics.mjs` | 1 |
| `scripts/check-run388-research-schedule-quota.mjs` | 1 |
| `scripts/check-run389-research-team-roles.mjs` | 1 |
| `scripts/check-run390-read-grant-repair.mjs` | 1 |
| `scripts/check-run391-phaseA-onboarding-identity-gate.mjs` | 1 |
| `scripts/check-run392-pi-identity-profile-and-optional-gates.mjs` | 1 |
| `scripts/check-run393-phaseB-onboarding-ux.mjs` | 1 |
| `scripts/check-run394-phase5-6-profile-storage.mjs` | 1 |
| `scripts/check-run395-phase9-release-acceptance.mjs` | 1 |
| `scripts/check-run396-wallet-payout-history-membership-rewards.mjs` | 1 |
| `scripts/check-run397-membership-rewards-referral.mjs` | 1 |
| `scripts/check-run398-referral-session-isolation.mjs` | 1 |
| `scripts/check-run400-welcome-signin-ux.mjs` | 1 |
| `scripts/check-run401-cross-surface-polish.mjs` | 1 |
| `scripts/check-run402-net-first-withdrawal-fee.mjs` | 1 |
| `scripts/check-run403-reward-card-visible.mjs` | 1 |
| `scripts/check-run404-pi-username-canonical-display.mjs` | 1 |
| `scripts/check-run405-local-handoff.mjs` | 1 |
| `scripts/check-run406-server-read-wallet-repair.mjs` | 1 |
| `scripts/check-run407-audit-integration.mjs` | 1 |
| `scripts/check-run409-executive-premium.mjs` | 1 |
| `scripts/check-run410-marketplace-maturity.mjs` | 1 |
| `scripts/check-run411-marketplace-commerce-reliability.mjs` | 1 |
| `scripts/check-run412-testnet-withdrawal-readiness.mjs` | 1 |
| `scripts/check-run424-wallet-session-integrity.mjs` | 1 |
| `scripts/check-run425-profile-upsert-idempotency.mjs` | 1 |
| `scripts/check-run426-phase0-social-experience-foundation.mjs` | 1 |
| `scripts/check-run427-phase1-community-directory.mjs` | 1 |
| `scripts/check-run428-phase1-social-connections.mjs` | 1 |
| `scripts/check-run429-durable-community-invitations.mjs` | 1 |
| `scripts/check-run430-phase2-social-engagement.mjs` | 1 |
| `scripts/check-run431-phase2-discovery-preferences.mjs` | 1 |
| `scripts/check-run432-community-create-flow.mjs` | 1 |
| `scripts/check-run433-phase2-integrated-social-transformation.mjs` | 1 |
| `scripts/check-run434-phase3-authority-boundaries.mjs` | 1 |
| `scripts/check-run435-phase3-identity-input-classification.mjs` | 1 |
| `scripts/check-run437-phase3-reconciliation-pack.mjs` | 1 |
| `scripts/check-run440-session-rotation-cas.mjs` | 1 |
| `scripts/check-run441-identity-boundaries.mjs` | 1 |
| `scripts/check-run444-testnet-payment-rails.mjs` | 1 |
| `scripts/check-run445-earnings-dashboard-snap-scope.mjs` | 1 |
| `scripts/check-run446-marketplace-spend-signature.mjs` | 1 |
| `scripts/check-run447-community-role-normalization.mjs` | 1 |
| `scripts/check-run448-discovery-toast-and-operational-hash.mjs` | 1 |
| `scripts/check-run449-env-template-restoration.mjs` | 1 |
| `scripts/check-run450-wallet-withdrawal-membership-referral-missions.mjs` | 1 |
| `scripts/check-run451-testnet-economy-activation.mjs` | 1 |
| `scripts/check-run452-create-others-scroll.mjs` | 1 |
| `scripts/check-run453-shell-viewport-navigation.mjs` | 1 |
| `scripts/check-run454-seller-centre-release.mjs` | 1 |
| `scripts/check-run455-events-service-unblock.mjs` | 1 |
| `scripts/check-run456-impact-history-release.mjs` | 1 |
| `scripts/check-run457-creator-studio-account-integrity.mjs` | 1 |
| `scripts/check-run458-marketplace-cart-account-isolation.mjs` | 1 |
| `scripts/check-run459-marketplace-order-transparency.mjs` | 1 |
| `scripts/check-run460-referral-read-hardening.mjs` | 1 |
| `scripts/check-run461-reward-claim-response-integrity.mjs` | 1 |
| `scripts/check-run462-client-request-bounds.mjs` | 1 |
| `scripts/check-run463-dialog-and-money-ux-baseline.mjs` | 1 |
| `scripts/check-run464-sheet-a11y-and-action-guards.mjs` | 1 |
| `scripts/check-run465-overlay-semantics-and-control-labels.mjs` | 1 |
| `scripts/check-run466-search-notification-keyboard.mjs` | 1 |
| `scripts/check-run467-keyboard-cards-and-notification-sections.mjs` | 1 |
| `scripts/check-run468-touch-target-expansion.mjs` | 1 |
| `scripts/check-run469-overlay-hook-and-search-input.mjs` | 1 |
| `scripts/check-run470-money-action-single-flight.mjs` | 1 |
| `scripts/check-run472-membership-attempt-reference.mjs` | 1 |
| `scripts/check-run473-post-curation-audit.mjs` | 1 |
| `scripts/check-run474-comments-saves-audit.mjs` | 1 |
| `scripts/check-run475-messaging-store-writes.mjs` | 1 |
| `scripts/check-run476-messaging-send-receipts.mjs` | 1 |
| `scripts/check-run476-relative-supabase-fetch.mjs` | 1 |
| `scripts/check-run477-notification-outage-truth.mjs` | 1 |
| `scripts/check-run478-conversation-prefs-truth.mjs` | 1 |
| `scripts/check-run479-community-role-truth.mjs` | 1 |
| `scripts/check-run480-saved-list-visibility.mjs` | 1 |
| `scripts/check-run481-search-status-truth.mjs` | 1 |
| `scripts/check-run482-passkeys-load-truth.mjs` | 1 |
| `scripts/check-run483-list-failure-truth.mjs` | 1 |
| `scripts/check-run484-identity-scan-input-label.mjs` | 1 |
| `scripts/check-run486-research-form-labels.mjs` | 1 |
| `scripts/check-run487-exam-and-preview-labels.mjs` | 1 |
| `scripts/check-run487-toast-safe-message.mjs` | 1 |
| `scripts/check-run488-notification-bell-i18n.mjs` | 1 |
| `scripts/check-run489-story-viewer-keys.mjs` | 1 |
| `scripts/check-run490-lightbox-arrow-keys.mjs` | 1 |
| `scripts/check-run491-marketplace-price-input.mjs` | 1 |
| `scripts/check-run493-community-mute-truth.mjs` | 1 |
| `scripts/check-run494-notification-mark-all-truth.mjs` | 1 |
| `scripts/check-run495-messaging-toast-and-retry-draft.mjs` | 1 |
| `scripts/check-run496-voice-note-delivery.mjs` | 1 |
| `scripts/check-run497-no-contradictory-success-toasts.mjs` | 1 |
| `scripts/check-run498-nav-attention-and-interest-chips.mjs` | 1 |
| `scripts/check-run499-close-button-touch-targets.mjs` | 1 |
| `scripts/check-run501-messages-count-badge-and-toast-dismiss.mjs` | 1 |
| `scripts/check-run503-durable-discovery-rsvp.mjs` | 1 |
| `scripts/check-run504-notification-outage-presence-durability.mjs` | 1 |
| `scripts/check-run505-conversation-inbox-outage-integrity.mjs` | 1 |
| `scripts/check-run506-direct-call-control-state.mjs` | 1 |
| `scripts/check-run508-secure-idempotency-and-reactions.mjs` | 1 |
| `scripts/check-run509-secure-random-sweep.mjs` | 1 |
| `scripts/check-run510-rpc-source-drift.mjs` | 1 |
| `scripts/check-run511-marketplace-positive-price.mjs` | 1 |
| `scripts/check-run512-testnet-profile-parity.mjs` | 1 |
| `scripts/check-run514-one-line-post-actions.mjs` | 1 |
| `scripts/check-run515-media-upload-csp.mjs` | 1 |
| `scripts/check-run516-payout-unstarted-recovery.mjs` | 1 |
| `scripts/check-run518-service-role-select-grants.mjs` | 1 |
| `scripts/check-run519-pi-create-rejection-recovery.mjs` | 1 |
| `scripts/check-run520-payout-failure-auto-refund.mjs` | 1 |
| `scripts/check-run521-pi-create-rejection-reason.mjs` | 1 |
| `scripts/check-run522-premium-wallet-and-reconsent.mjs` | 1 |
| `scripts/check-run523-pi-payments-scope.mjs` | 1 |
| `scripts/check-run524-success-moments.mjs` | 1 |
| `scripts/check-run525-platform-checkout-orchestration.mjs` | 1 |
| `scripts/check-run529-internal-refunds.mjs` | 1 |
| `scripts/check-run532-wallet-welcome-presentation.mjs` | 1 |
| `scripts/check-run533-registration-welcome-recovery.mjs` | 1 |
| `scripts/check-run534-curation-reward-consent-and-dismissal.mjs` | 1 |
| `scripts/check-run535-scroll-stability.mjs` | 1 |
| `scripts/check-run537-immersive-navigation-community-scroll.mjs` | 1 |
| `scripts/check-run539-native-device-pin-keyboard.mjs` | 1 |
| `scripts/check-run540-messages-header-density.mjs` | 1 |
| `scripts/check-run541-direct-calling-foundation.mjs` | 1 |
| `scripts/check-run542-community-experience.mjs` | 1 |
| `scripts/check-run543-community-production.mjs` | 1 |
| `scripts/check-run544-community-depth.mjs` | 1 |
| `scripts/check-run545-messaging-production.mjs` | 1 |
| `scripts/check-run546-discovery-community-depth.mjs` | 1 |
| `scripts/check-run547-discovery-community-second-pass.mjs` | 1 |
| `scripts/check-run548-discovery-community-build-repair.mjs` | 1 |
| `scripts/check-run549-home-feed-community-hardening.mjs` | 1 |
| `scripts/check-run550-composer-community-hardening.mjs` | 1 |
| `scripts/check-run552-composer-production-readiness.mjs` | 1 |
| `scripts/check-run553-composer-community-second-pass.mjs` | 1 |
| `scripts/check-run554-profile-production-readiness.mjs` | 1 |
| `scripts/check-run555-profile-card-editor-hardening.mjs` | 1 |
| `scripts/check-run556-profile-community-deep-hardening.mjs` | 1 |
| `scripts/check-run557-profile-community-production-hardening.mjs` | 1 |
| `scripts/check-run558-rewards-deep-hardening.mjs` | 1 |
| `scripts/check-run559-membership-production.mjs` | 1 |
| `scripts/check-run560-membership-entitlement-hardening.mjs` | 1 |
| `scripts/check-run561-membership-benefit-integration.mjs` | 1 |
| `scripts/check-run562-onboarding-production.mjs` | 1 |
| `scripts/check-run563-transaction-pin-hardening.mjs` | 1 |
| `scripts/check-run564-notification-production.mjs` | 1 |
| `scripts/check-run565-notification-hardening.mjs` | 1 |
| `scripts/check-run566-notification-delivery-history.mjs` | 1 |
| `scripts/check-run567-notification-activation-readiness.mjs` | 1 |
| `scripts/check-run568-webcrypto-buffer-source.mjs` | 1 |
| `scripts/check-run569-deno-edge-typescript-boundary.mjs` | 1 |
| `scripts/check-run571-pin-entry-ux.mjs` | 1 |
| `scripts/check-run572-post-engagement-rosters.mjs` | 1 |
| `scripts/check-run573-engagement-roster-pagination.mjs` | 1 |
| `scripts/check-run574-unique-post-viewers.mjs` | 1 |
| `scripts/check-run575-search-filter-unification.mjs` | 1 |
| `scripts/check-run576-deployment-preflight.mjs` | 1 |
| `scripts/check-run578-phase1-foundation.mjs` | 1 |
| `scripts/check-run582-financial-boundary-audit.mjs` | 1 |
| `scripts/check-run584-phase1-architecture-authority.mjs` | 1 |
| `scripts/check-run585-phase1-complete-architecture.mjs` | 1 |
| `scripts/check-run586-phase2-home-feed-foundation.mjs` | 1 |
| `scripts/check-run587-phase2-home-feed-phase3-prep.mjs` | 1 |
| `scripts/check-run588-phase2-closeout-phase3-identity.mjs` | 1 |
| `scripts/check-run589-phase3-closeout-phase4-discovery.mjs` | 1 |
| `scripts/check-run590-phase4-closeout-phase5-start.mjs` | 1 |
| `scripts/check-run591-phase5-closeout-phase6-start.mjs` | 1 |
| `scripts/check-run592-phase6-closeout-phase7-start.mjs` | 1 |
| `scripts/check-run593-phase7-match-block-boundary.mjs` | 1 |
| `scripts/check-run594-atomic-matching-block-boundary.mjs` | 1 |
| `scripts/check-run595-match-notification-recovery.mjs` | 1 |
| `scripts/check-run596-phase7-search-keyset.mjs` | 1 |
| `scripts/check-run597-search-mute-privacy.mjs` | 1 |
| `scripts/check-run598-phase7-matching-outbox.mjs` | 1 |
| `scripts/check-run600-phase9-operator-audit-identity.mjs` | 1 |
| `scripts/check-run601-phase9-creator-funding-actor.mjs` | 1 |
| `scripts/check-run605-hobby-cron-compat.mjs` | 1 |
| `scripts/check-run607-ecosystem-directory-redesign.mjs` | 1 |
| `scripts/check-run609-navigation-rebalance.mjs` | 1 |
| `scripts/check-run616-community-chat-membership-automation.mjs` | 1 |
| `scripts/check-run617-community-visual-system.mjs` | 1 |
| `scripts/check-run618-operator-mutation-throttles.mjs` | 1 |
| `scripts/check-run620-community-profile-ux.mjs` | 1 |
| `scripts/check-run621-message-scroll-reader-position.mjs` | 1 |
| `scripts/check-run622-social-reliability-accessibility.mjs` | 1 |
| `scripts/check-run623-media-send-retry-contract.mjs` | 1 |
| `scripts/check-run624-post-detail-action-parity.mjs` | 1 |
| `scripts/check-run629-creator-brand-workspace.mjs` | 1 |
| `scripts/check-run629-creator-scheduled-publishing.mjs` | 1 |
| `scripts/check-run629-research-collaboration-and-advanced-report.mjs` | 1 |
| `scripts/check-run630-cloud-drafts-and-report-history.mjs` | 1 |
| `scripts/check-run631-phaseC-productivity-foundation.mjs` | 1 |
| `scripts/check-run632-phaseC-productivity-expansion.mjs` | 1 |
| `scripts/check-run633-productivity-portfolio.mjs` | 1 |
| `scripts/check-run634-productivity-relationships-and-runs.mjs` | 1 |
| `scripts/check-run635-productivity-task-notes.mjs` | 1 |
| `scripts/check-run636-productivity-dependencies.mjs` | 1 |
| `scripts/check-run637-productivity-milestones.mjs` | 1 |
| `scripts/check-run638-productivity-team-platform.mjs` | 1 |
| `scripts/check-run639-messaging-interactions.mjs` | 1 |
| `scripts/check-run640-messaging-preferences.mjs` | 1 |
| `scripts/check-run641-messaging-lifecycle.mjs` | 1 |
| `scripts/check-run642-community-social-integrity.mjs` | 1 |
| `scripts/check-run643-community-rsvp-lifecycle.mjs` | 1 |
| `scripts/check-run644-community-governance-lifecycle.mjs` | 1 |
| `scripts/check-run645-economic-integrity.mjs` | 1 |
| `scripts/check-run646-economic-overview.mjs` | 1 |
| `scripts/check-run647-economic-operations.mjs` | 1 |
| `scripts/check-run648-marketplace-relationships.mjs` | 1 |
| `scripts/check-run649-marketplace-reviews.mjs` | 1 |
| `scripts/check-run650-marketplace-negotiation-protection.mjs` | 1 |
| `scripts/check-run651-cross-service-workflow.mjs` | 1 |
| `scripts/check-run652-marketplace-notification-bridges.mjs` | 1 |
| `scripts/check-run653-service-event-recovery.mjs` | 1 |
| `scripts/check-run654-domain-outbox-dispatch.mjs` | 1 |
| `scripts/check-run655-atomic-domain-outbox-producers.mjs` | 1 |
| `scripts/check-run656-discovery-relationship-integrity.mjs` | 1 |
| `scripts/check-run657-payout-execution-defaults.mjs` | 1 |
| `scripts/check-run660-project-hardening.mjs` | 1 |
| `scripts/check-run661-stale-hold-boundary.mjs` | 1 |
| `scripts/check-run663-experience-quality.mjs` | 1 |
| `scripts/check-run664-notification-push-request-hardening.mjs` | 1 |
| `scripts/check-run665-report-intake-fail-closed.mjs` | 1 |
| `scripts/check-run666-backend-audit.mjs` | 1 |
| `scripts/check-run667-backend-review.mjs` | 1 |
| `scripts/check-run668-social-outbox-rpc-binding.mjs` | 1 |
| `scripts/check-run669-social-outbox-result-narrowing.mjs` | 1 |
| `scripts/check-run671-mainnet-profile.mjs` | 1 |
| `scripts/check-run673-five-section-experience-polish.mjs` | 1 |
| `scripts/check-run674-product-experience-v2.mjs` | 1 |
| `scripts/check-run675-premium-system-v3.mjs` | 1 |
| `scripts/check-run677-user-experience.mjs` | 1 |
| `scripts/check-run679-dependency-remediation.mjs` | 1 |
| `scripts/check-run680-media-storage-experience.mjs` | 1 |
| `scripts/check-run681-atlas-experience.mjs` | 1 |
| `scripts/check-run682-pi-mainnet-compliance.mjs` | 1 |
| `scripts/check-run683-mainnet-isolation.mjs` | 1 |
| `scripts/check-run684-mainnet-boundary.mjs` | 1 |
| `scripts/check-run685-world-class-experience.mjs` | 1 |
| `scripts/check-run686-premium-refinement.mjs` | 1 |
| `scripts/check-run686-testnet-full-feature-profile.mjs` | 1 |
| `scripts/check-run688-testnet-pi-bonus-ghc-membership.mjs` | 1 |
| `scripts/check-run689-release-parity.mjs` | 1 |
| `scripts/check-run690-testnet-release-readiness.mjs` | 1 |
| `scripts/check-run691-user-messaging-delivery.mjs` | 1 |
| `scripts/check-run694-mainnet-payout-isolation.mjs` | 1 |
| `scripts/check-run696-plans1-4.mjs` | 1 |
| `scripts/check-run697-production-env-purity.mjs` | 1 |
| `scripts/check-run698-plan5-verification.mjs` | 1 |
| `scripts/check-run699-plan6-release-gate.mjs` | 1 |
| `scripts/check-run700-plan1-4-reconciliation.mjs` | 1 |
| `scripts/check-run701-membership-statistics.mjs` | 1 |
| `scripts/check-run701-pi-subscription-service-631.mjs` | 1 |
| `scripts/check-run719-phase4-transport-hospitality-ux.mjs` | 1 |
| `scripts/check-run720-signature-stripe-system.mjs` | 1 |
| `scripts/check-run721-product-wide-first-wave.mjs` | 1 |
| `scripts/check-run723-12-service-visual-refinement.mjs` | 1 |
| `scripts/check-run725-dual-environment-integrity.mjs` | 1 |
| `scripts/check-run725-immersive-experience.mjs` | 1 |
| `scripts/check-run728-authoritative-rpc-source-recovery.mjs` | 1 |
| `scripts/check-run730-pi-a2u-dual-network-readiness.mjs` | 1 |
| `scripts/check-run732-messaging-write-acl.mjs` | 1 |
| `scripts/check-run733-community-repair.mjs` | 1 |
| `scripts/check-run733-wallet-pi-scope-and-contrast.mjs` | 1 |
| `scripts/check-run734-page-tools-media-download.mjs` | 1 |
| `scripts/check-run745-wallet-and-subscription.mjs` | 1 |
| `scripts/check-run746-community-report-shortcut.mjs` | 1 |
| `scripts/check-run747-pi-only-marketplace-ui.mjs` | 1 |
| `scripts/check-run748-pi-only-community-fee.mjs` | 1 |
| `scripts/check-run749-mainnet-ghc-commercial-spend-guard.mjs` | 1 |
| `scripts/check-run750-vercel-environment-separation.mjs` | 1 |
| `scripts/check-scoped-evidence-engine.mjs` | 1 |
| `scripts/check-secret-patterns.mjs` | 1 |
| `scripts/check-section-refresh.mjs` | 1 |
| `scripts/check-security-audit-20261109.mjs` | 1 |
| `scripts/check-security-definer-acl.mjs` | 1 |
| `scripts/check-security-headers.mjs` | 1 |
| `scripts/check-services-directory-release-gate.mjs` | 1 |
| `scripts/check-shell-realtime-scroll.mjs` | 1 |
| `scripts/check-social-story-profile-media-ux.mjs` | 1 |
| `scripts/check-social-upstream-timeouts.mjs` | 1 |
| `scripts/check-spend-bounded-json-import.mjs` | 1 |
| `scripts/check-sql-lexical-integrity.mjs` | 1 |
| `scripts/check-stories-rail-v2.mjs` | 1 |
| `scripts/check-supabase-mainnet-release-gate.mjs` | 1 |
| `scripts/check-supabase-migration-layout.mjs` | 1 |
| `scripts/check-transfer-request-hardening.mjs` | 1 |
| `scripts/check-ui-navigation-responsive-audit-20261109.mjs` | 1 |
| `scripts/check-unified-wallet-card.mjs` | 1 |
| `scripts/check-vercel-build-hygiene.mjs` | 1 |
| `scripts/check-wallet-a2u-production-readiness.mjs` | 1 |
| `scripts/check-wallet-phase1-premium-home.mjs` | 1 |
| `scripts/check-wallet-phase2-asset-history.mjs` | 1 |
| `scripts/check-wallet-phase4-withdrawal-journey.mjs` | 1 |
| `scripts/check-wallet-phase5-release-gate.mjs` | 1 |
| `scripts/check-wallet-phase7-entry.mjs` | 1 |
| `scripts/check-wallet-premium-notification-wiring.mjs` | 1 |
| `scripts/check-wallet-rewards-phase3-transparency.mjs` | 1 |
| `scripts/check-wallet-security-hardening.mjs` | 1 |
| `scripts/check-wallet-upgrades-source.mjs` | 1 |
| `scripts/check-wallet-utility-reliability.mjs` | 1 |
| `scripts/check-withdrawals-health.mjs` | 1 |
| `scripts/check-workflow-yaml.mjs` | 1 |
| `scripts/fixtures` | 19 |
| `scripts/generate-migration-inventory.mjs` | 1 |
| `scripts/generate-run579-platform-inventory.mjs` | 1 |
| `scripts/generate-run580-runtime-screen-map.mjs` | 1 |
| `scripts/generate-run581-screen-data-trace.mjs` | 1 |
| `scripts/generate-run583-financial-rpc-trace.mjs` | 1 |
| `scripts/generate-run584-phase1-architecture-authority.mjs` | 1 |
| `scripts/generate-run585-phase1-complete-architecture-audit.mjs` | 1 |
| `scripts/generate-web-push-keys.mjs` | 1 |
| `scripts/lib` | 6 |
| `scripts/operator-live-e2e-media-dm.mjs` | 1 |
| `scripts/operator-live-e2e-pi-earnings.mjs` | 1 |
| `scripts/operator-live-e2e-product.mjs` | 1 |
| `scripts/operator-live-e2e-social.mjs` | 1 |
| `scripts/operator-live-e2e.mjs` | 1 |
| `scripts/operator-multiuser-migrations.mjs` | 1 |
| `scripts/operator-notification-two-device-acceptance.mjs` | 1 |
| `scripts/operator-phase42-pi-testnet-e2e.mjs` | 1 |
| `scripts/operator-phase5-gate.mjs` | 1 |
| `scripts/operator-phase7-runtime-hardening.mjs` | 1 |
| `scripts/operator-stage2-financial-gates.mjs` | 1 |
| `scripts/operator-verify-migration-defs.mjs` | 1 |
| `scripts/package-run699-release.mjs` | 1 |
| `scripts/preflight-testnet-deployment.mjs` | 1 |
| `scripts/prepare-vercel-build.mjs` | 1 |
| `scripts/print-migration-checklist.mjs` | 1 |
| `scripts/reconcile-run700-migration-history.mjs` | 1 |
| `scripts/report-build-footprint.mjs` | 1 |
| `scripts/run-prebuild-checks.mjs` | 1 |
| `scripts/run695-route-loader.mjs` | 1 |
| `scripts/scan-production-safety.mjs` | 1 |
| `scripts/test-bounded-json-runtime.mjs` | 1 |
| `scripts/test-charity-impact.mjs` | 1 |
| `scripts/test-database-restore-evidence-validator.mjs` | 1 |
| `scripts/test-ecosystem-service-registry.mjs` | 1 |
| `scripts/test-election-reconciliation.mjs` | 1 |
| `scripts/test-events-discovery.mjs` | 1 |
| `scripts/test-evidence-file-signatures.mjs` | 1 |
| `scripts/test-fee-referral-contract.mjs` | 1 |
| `scripts/test-held-migrations-readiness.mjs` | 1 |
| `scripts/test-marketplace-search-normalization.mjs` | 1 |
| `scripts/test-no-merge-conflict-markers.mjs` | 1 |
| `scripts/test-optional-provider-isolation.mjs` | 1 |
| `scripts/test-pass40-feed-reconciliation.mjs` | 1 |
| `scripts/test-pass42-marketplace-record-mappers.mjs` | 1 |
| `scripts/test-pass43-domain-session-bridges.mjs` | 1 |
| `scripts/test-pass45-rate-limit-contract.mjs` | 1 |
| `scripts/test-phase1-ledger-atomic-guards.mjs` | 1 |
| `scripts/test-phase1-marketplace-trust-speed.mjs` | 1 |
| `scripts/test-phase10-filtering.mjs` | 1 |
| `scripts/test-phase10-navigation-media.mjs` | 1 |
| `scripts/test-phase10-service-worker-policy.mjs` | 1 |
| `scripts/test-phase102-filter-contract.mjs` | 1 |
| `scripts/test-phase11-notification-account-isolation.mjs` | 1 |
| `scripts/test-phase11-notification-actions.mjs` | 1 |
| `scripts/test-phase11-notification-priority.mjs` | 1 |
| `scripts/test-phase1122-delivery-capabilities.mjs` | 1 |
| `scripts/test-phase1123-notification-preferences.mjs` | 1 |
| `scripts/test-phase1124-push-contract.mjs` | 1 |
| `scripts/test-phase1125-push-secrets.mjs` | 1 |
| `scripts/test-phase18-media-session-cache.mjs` | 1 |
| `scripts/test-phase19-tip-idempotency.mjs` | 1 |
| `scripts/test-phase2-account-switch-engagement.mjs` | 1 |
| `scripts/test-phase2-marketplace-discovery-seller.mjs` | 1 |
| `scripts/test-phase2-messaging-attachment-policy.mjs` | 1 |
| `scripts/test-phase2-spend-rpc-contract.mjs` | 1 |
| `scripts/test-phase28-wallet-consent.mjs` | 1 |
| `scripts/test-phase3-durable-media-url.mjs` | 1 |
| `scripts/test-phase3-marketplace-saved-addresses.mjs` | 1 |
| `scripts/test-phase3-marketplace-sort.mjs` | 1 |
| `scripts/test-phase3-money-auth-behaviour.mjs` | 1 |
| `scripts/test-phase3-performance-budgets.mjs` | 1 |
| `scripts/test-phase3-safe-community-counts.mjs` | 1 |
| `scripts/test-phase4-marketplace-cart.mjs` | 1 |
| `scripts/test-phase4-profile-identity-snapshot.mjs` | 1 |
| `scripts/test-phase4-recovery-release-gate.mjs` | 1 |
| `scripts/test-phase5-discovery-ranking.mjs` | 1 |
| `scripts/test-phase5-feed-preferences.mjs` | 1 |
| `scripts/test-phase5-feed-quality.mjs` | 1 |
| `scripts/test-phase6-profile-relationship-index.mjs` | 1 |
| `scripts/test-phase7-community-cache-isolation.mjs` | 1 |
| `scripts/test-phase7-professional-identity-sanitizer.mjs` | 1 |
| `scripts/test-phase7-public-profile-privacy.mjs` | 1 |
| `scripts/test-phase8-cross-domain-settlement.mjs` | 1 |
| `scripts/test-phase9-marketplace-contracts.mjs` | 1 |
| `scripts/test-phase9-membership-renewal-policy.mjs` | 1 |
| `scripts/test-phase9-membership-row-parser.mjs` | 1 |
| `scripts/test-phase9-pi-intent-contract.mjs` | 1 |
| `scripts/test-phase92-product-options.mjs` | 1 |
| `scripts/test-phase93-product-variants.mjs` | 1 |
| `scripts/test-phase94-marketplace-fulfilment.mjs` | 1 |
| `scripts/test-phaseD-community-policy.mjs` | 1 |
| `scripts/test-priority7-community-discovery.mjs` | 1 |
| `scripts/test-priority7-community-normalization.mjs` | 1 |
| `scripts/test-public-route-policy.mjs` | 1 |
| `scripts/test-research-intelligence-logic.mjs` | 1 |
| `scripts/test-run265-payout-recovery-simulation.mjs` | 1 |
| `scripts/test-run272-comment-thread-utils.mjs` | 1 |
| `scripts/test-run272-vercel-build-prep.mjs` | 1 |
| `scripts/test-run283-active-module-upgrades.mjs` | 1 |
| `scripts/test-run284-match-inbox-privacy.mjs` | 1 |
| `scripts/test-run288-permission-identity.mjs` | 1 |
| `scripts/test-run289-notification-deep-links.mjs` | 1 |
| `scripts/test-run291-payout-release-safety.mjs` | 1 |
| `scripts/test-run313-transaction-coordinator.mjs` | 1 |
| `scripts/test-run317-browser-safe-crypto.mjs` | 1 |
| `scripts/test-run332-pi-environment-classification.mjs` | 1 |
| `scripts/test-run333-final-audit-env.mjs` | 1 |
| `scripts/test-run341-identity-lifecycle.mjs` | 1 |
| `scripts/test-run372-identity-principal.mjs` | 1 |
| `scripts/test-run373-pi-sandbox-frame-classification.mjs` | 1 |
| `scripts/test-run374-pi-app-cdn-host.mjs` | 1 |
| `scripts/test-run375-pi-sdk-early-loader.mjs` | 1 |
| `scripts/test-run382-supabase-rest-headers.mjs` | 1 |
| `scripts/test-run384-testnet-unlock-fence.mjs` | 1 |
| `scripts/test-run394-profile-completion.mjs` | 1 |
| `scripts/test-run432-community-create-draft.mjs` | 1 |
| `scripts/test-run434-operator-key-isolation.mjs` | 1 |
| `scripts/test-run440-session-rotation.mjs` | 1 |
| `scripts/test-run441-identity-boundaries.mjs` | 1 |
| `scripts/test-run459-marketplace-order-transparency.mjs` | 1 |
| `scripts/test-run467-date-buckets.mjs` | 1 |
| `scripts/test-run471-amount-input.mjs` | 1 |
| `scripts/test-run476-economy-notification-store.mjs` | 1 |
| `scripts/test-run477-notification-outage-truth.mjs` | 1 |
| `scripts/test-run492-ghc-and-sku-comma-price.mjs` | 1 |
| `scripts/test-run498-unread-attention.mjs` | 1 |
| `scripts/test-run521-pi-create-rejection-reason.mjs` | 1 |
| `scripts/test-run522-payout-consent-epoch.mjs` | 1 |
| `scripts/test-run523-pi-payments-scope.mjs` | 1 |
| `scripts/test-run524-incoming-funds.mjs` | 1 |
| `scripts/test-run524-success-moment.mjs` | 1 |
| `scripts/test-run560-membership-entitlement-catalog.mjs` | 1 |
| `scripts/test-run561-membership-benefit-policy.mjs` | 1 |
| `scripts/test-run562-device-pin.mjs` | 1 |
| `scripts/test-run564-notification-source-health.mjs` | 1 |
| `scripts/test-run566-history-cursor.mjs` | 1 |
| `scripts/test-run566-push-envelope.mjs` | 1 |
| `scripts/test-run567-push-delivery-policy.mjs` | 1 |
| `scripts/test-run586-architecture-bridges.mjs` | 1 |
| `scripts/test-run589-wallet-account-fence.mjs` | 1 |
| `scripts/test-run590-wallet-reconciliation.mjs` | 1 |
| `scripts/test-run592-call-signal-policy.mjs` | 1 |
| `scripts/test-run604-phase7-phase8-readiness.mjs` | 1 |
| `scripts/test-run651-cross-service-workflow.mjs` | 1 |
| `scripts/test-run656-discovery-relationship-integrity.mjs` | 1 |
| `scripts/test-run657-payout-execution-defaults.mjs` | 1 |
| `scripts/test-run660-transfer-error-normalization.mjs` | 1 |
| `scripts/test-run661-stale-hold-contract.mjs` | 1 |
| `scripts/test-run690-testnet-preflight.mjs` | 1 |
| `scripts/test-run691-gif-attachment-policy.mjs` | 1 |
| `scripts/test-run694-mainnet-payout-isolation.mjs` | 1 |
| `scripts/test-run695-mainnet-route-rpc-isolation.mjs` | 1 |
| `scripts/test-run697-production-env-purity.mjs` | 1 |
| `scripts/test-run698-plan5-verification.mjs` | 1 |
| `scripts/test-run699-plan6-release-gate.mjs` | 1 |
| `scripts/test-run700-migration-reconciler.mjs` | 1 |
| `scripts/test-run700-plan1-4-reconciliation.mjs` | 1 |
| `scripts/test-services-directory.mjs` | 1 |
| `scripts/test-social-events-contract.mjs` | 1 |
| `scripts/test-social-target-id-sanitizer.mjs` | 1 |
| `scripts/test-supabase-migration-layout.mjs` | 1 |
| `scripts/test-wallet-amount-helpers.mjs` | 1 |
| `scripts/test-wallet-csv-safety.mjs` | 1 |
| `scripts/ts-alias-loader.mjs` | 1 |
| `scripts/validate-database-restore-evidence.mjs` | 1 |
| `scripts/verify-database-backup-artifact.mjs` | 1 |
| `scripts/verify-economy-stage1-gates.mjs` | 1 |
| `scripts/verify-legal-public.mjs` | 1 |
| `scripts/verify-massive-messaging-upgrade.mjs` | 1 |
| `scripts/verify-phase-economy-membership-rewards-228.mjs` | 1 |
| `scripts/verify-phase-feed-creator-226.mjs` | 1 |
| `scripts/verify-phase-marketplace-seller-227.mjs` | 1 |
| `scripts/verify-phase14-static.mjs` | 1 |
| `scripts/verify-pi-backend-lock.mjs` | 1 |
| `scripts/verify-production-release.mjs` | 1 |
| `supabase/functions` | 4 |

## App Router coverage

- Page entrypoints: 14
- App Router route/layout/loading/error/template entrypoints: 357
- API route handlers: 337

### All route entrypoints

- `app/admin/a2u-qualification/page.tsx`
- `app/admin/treasury/page.tsx`
- `app/api/account/export/route.ts`
- `app/api/account/lifecycle/route.ts`
- `app/api/admin/a2u-qualification/route.ts`
- `app/api/admin/creator-rewards/fund/route.ts`
- `app/api/admin/creator-rewards/settle/route.ts`
- `app/api/admin/marketplace/listing-reports/route.ts`
- `app/api/admin/revenue-summary/route.ts`
- `app/api/admin/treasury/cases/route.ts`
- `app/api/admin/treasury/report/route.ts`
- `app/api/admin/treasury/summary/route.ts`
- `app/api/ads/verify/route.ts`
- `app/api/analytics/events/route.ts`
- `app/api/analytics/vitals/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/auth/onboarding-complete/route.ts`
- `app/api/auth/pi/route.ts`
- `app/api/auth/session/route.ts`
- `app/api/auth/sessions/[sessionId]/revoke/route.ts`
- `app/api/auth/sessions/revoke-others/route.ts`
- `app/api/auth/sessions/route.ts`
- `app/api/auth/step-up/route.ts`
- `app/api/auth/webauthn/authenticate/options/route.ts`
- `app/api/auth/webauthn/authenticate/verify/route.ts`
- `app/api/auth/webauthn/credentials/route.ts`
- `app/api/auth/webauthn/register/options/route.ts`
- `app/api/auth/webauthn/register/verify/route.ts`
- `app/api/business/monetization/route.ts`
- `app/api/communities/[id]/chat/route.ts`
- `app/api/communities/[id]/invitations/route.ts`
- `app/api/communities/[id]/join/route.ts`
- `app/api/communities/[id]/members/route.ts`
- `app/api/communities/[id]/platform/route.ts`
- `app/api/communities/[id]/polls/route.ts`
- `app/api/communities/[id]/posts/route.ts`
- `app/api/communities/[id]/requests/route.ts`
- `app/api/communities/[id]/roles/route.ts`
- `app/api/communities/create-fee/route.ts`
- `app/api/communities/invitations/[inviteId]/route.ts`
- `app/api/communities/invitations/route.ts`
- `app/api/communities/requests/route.ts`
- `app/api/communities/route.ts`
- `app/api/community-statistics/route.ts`
- `app/api/connections/accept/route.ts`
- `app/api/connections/decline/route.ts`
- `app/api/connections/request/route.ts`
- `app/api/economy/account/route.ts`
- `app/api/economy/catalog/route.ts`
- `app/api/economy/earnings/adapters/route.ts`
- `app/api/economy/earnings/charity/route.ts`
- `app/api/economy/earnings/platform/route.ts`
- `app/api/economy/earnings/quote/route.ts`
- `app/api/economy/earnings/registration-bonus/route.ts`
- `app/api/economy/earnings/route.ts`
- `app/api/economy/earnings/withdrawable/route.ts`
- `app/api/economy/earnings/withdrawals/cancel/route.ts`
- `app/api/economy/earnings/withdrawals/execute/route.ts`
- `app/api/economy/earnings/withdrawals/process/route.ts`
- `app/api/economy/earnings/withdrawals/readiness/route.ts`
- `app/api/economy/earnings/withdrawals/route.ts`
- `app/api/economy/health/route.ts`
- `app/api/economy/ledger/credit/route.ts`
- `app/api/economy/ledger/spend/route.ts`
- `app/api/economy/maintenance/release-stale-holds/route.ts`
- `app/api/economy/missions/progress/route.ts`
- `app/api/economy/notifications/[id]/read/route.ts`
- `app/api/economy/notifications/read-all/route.ts`
- `app/api/economy/notifications/route.ts`
- `app/api/economy/notifications/unread-count/route.ts`
- `app/api/economy/overview/route.ts`
- `app/api/economy/packs/intent/route.ts`
- `app/api/economy/pi-acquisition-policy/route.ts`
- `app/api/economy/policy/route.ts`
- `app/api/economy/public-id/me/route.ts`
- `app/api/economy/public-id/resolve/route.ts`
- `app/api/economy/purchase-ghc/route.ts`
- `app/api/economy/rewards/claim/route.ts`
- `app/api/economy/rewards/claim-matured/route.ts`
- `app/api/economy/rewards/daily/route.ts`
- `app/api/economy/rewards/evaluate/route.ts`
- `app/api/economy/rewards/pi-cashback/claim/route.ts`
- `app/api/economy/rewards/pi-cashback/reconcile/route.ts`
- `app/api/economy/rewards/pi-cashback/route.ts`
- `app/api/economy/scale/route.ts`
- `app/api/economy/statement/route.ts`
- `app/api/economy/supply/route.ts`
- `app/api/economy/transfer-requests/[requestId]/accept/route.ts`
- `app/api/economy/transfer-requests/[requestId]/cancel/route.ts`
- `app/api/economy/transfer-requests/[requestId]/decline/route.ts`
- `app/api/economy/transfer-requests/route.ts`
- `app/api/economy/transfers/[referenceId]/route.ts`
- `app/api/economy/transfers/route.ts`
- `app/api/economy/utility/route.ts`
- `app/api/economy/wallet/[userId]/route.ts`
- `app/api/economy/wallet/cross-reconcile/route.ts`
- `app/api/economy/wallet/summary/route.ts`
- `app/api/economy/withdrawals/operator/route.ts`
- `app/api/economy/withdrawals/route.ts`
- `app/api/ecosystem/charity/summary/route.ts`
- `app/api/ecosystem/events/route.ts`
- `app/api/engagement/pioneer-activity/route.ts`
- `app/api/field/admin/evidence/route.ts`
- `app/api/field/admin/reports/[id]/evidence/[evidenceId]/content/route.ts`
- `app/api/field/admin/reports/[id]/evidence/route.ts`
- `app/api/field/admin/reports/route.ts`
- `app/api/field/report/route.ts`
- `app/api/field/reports/[id]/evidence/complete/route.ts`
- `app/api/field/reports/[id]/evidence/intent/route.ts`
- `app/api/field/session/route.ts`
- `app/api/field/surveys/route.ts`
- `app/api/field/unlock/route.ts`
- `app/api/governance/moderation-log/route.ts`
- `app/api/governance/reports/route.ts`
- `app/api/health/live/route.ts`
- `app/api/health/media/route.ts`
- `app/api/health/route.ts`
- `app/api/health/withdrawals/route.ts`
- `app/api/identity/me/route.ts`
- `app/api/identity/pin-recovery/route.ts`
- `app/api/identity/wallet-authorization/route.ts`
- `app/api/identity/withdrawal-pin/route.ts`
- `app/api/internal/creator-publishing/dispatch/route.ts`
- `app/api/internal/evidence/scan-queue/route.ts`
- `app/api/internal/evidence/scan-result/route.ts`
- `app/api/internal/matching/outbox-worker/route.ts`
- `app/api/internal/messaging/worker/route.ts`
- `app/api/internal/notifications/push-worker/route.ts`
- `app/api/internal/notifications/push-worker/status/route.ts`
- `app/api/internal/social/outbox-worker/route.ts`
- `app/api/marketplace/addresses/route.ts`
- `app/api/marketplace/checkout-groups/route.ts`
- `app/api/marketplace/listing-fee/route.ts`
- `app/api/marketplace/listings/[listingId]/questions/[questionId]/answer/route.ts`
- `app/api/marketplace/listings/[listingId]/questions/route.ts`
- `app/api/marketplace/listings/[listingId]/report/route.ts`
- `app/api/marketplace/listings/route.ts`
- `app/api/marketplace/offers/[offerId]/route.ts`
- `app/api/marketplace/offers/route.ts`
- `app/api/marketplace/orders/[orderId]/commerce/route.ts`
- `app/api/marketplace/orders/[orderId]/conversation/route.ts`
- `app/api/marketplace/orders/[orderId]/pay/route.ts`
- `app/api/marketplace/orders/[orderId]/route.ts`
- `app/api/marketplace/orders/[orderId]/timeline/route.ts`
- `app/api/marketplace/orders/[orderId]/transition/route.ts`
- `app/api/marketplace/orders/route.ts`
- `app/api/marketplace/payouts/[requestId]/execute-bank/route.ts`
- `app/api/marketplace/payouts/[requestId]/reconcile/route.ts`
- `app/api/marketplace/payouts/[requestId]/reconcile-bank/route.ts`
- `app/api/marketplace/payouts/[requestId]/reconcile-ghc/route.ts`
- `app/api/marketplace/payouts/[requestId]/resolve-bank-exception/route.ts`
- `app/api/marketplace/payouts/[requestId]/transition/route.ts`
- `app/api/marketplace/payouts/[requestId]/transition-bank/route.ts`
- `app/api/marketplace/payouts/bank-account/resolve/route.ts`
- `app/api/marketplace/payouts/bank-beneficiaries/route.ts`
- `app/api/marketplace/payouts/bank-requests/route.ts`
- `app/api/marketplace/payouts/banks/route.ts`
- `app/api/marketplace/payouts/route.ts`
- `app/api/marketplace/reconciliation/route.ts`
- `app/api/marketplace/returns/[caseId]/route.ts`
- `app/api/marketplace/returns/route.ts`
- `app/api/marketplace/reviews/route.ts`
- `app/api/marketplace/saves/route.ts`
- `app/api/marketplace/sellers/follow/route.ts`
- `app/api/marketplace/storefront/route.ts`
- `app/api/matching/inbox/route.ts`
- `app/api/matching/signal/route.ts`
- `app/api/media/[id]/content/route.ts`
- `app/api/media/[id]/signed-url/route.ts`
- `app/api/media/direct-upload-complete/route.ts`
- `app/api/media/direct-upload-intent/route.ts`
- `app/api/media/health/route.ts`
- `app/api/media/route.ts`
- `app/api/membership/activate/route.ts`
- `app/api/membership/benefits/route.ts`
- `app/api/membership/lifecycle/route.ts`
- `app/api/membership/reconcile/route.ts`
- `app/api/membership/status/route.ts`
- `app/api/messaging/calls/[callId]/signals/route.ts`
- `app/api/messaging/calls/[callId]/transition/route.ts`
- `app/api/messaging/calls/config/route.ts`
- `app/api/messaging/calls/history/route.ts`
- `app/api/messaging/calls/intent/route.ts`
- `app/api/messaging/calls/route.ts`
- `app/api/messaging/conversations/[conversationId]/contacts/route.ts`
- `app/api/messaging/conversations/[conversationId]/expiry/route.ts`
- `app/api/messaging/conversations/[conversationId]/messages/route.ts`
- `app/api/messaging/conversations/[conversationId]/prefs/route.ts`
- `app/api/messaging/conversations/[conversationId]/presence/route.ts`
- `app/api/messaging/conversations/[conversationId]/read/route.ts`
- `app/api/messaging/conversations/[conversationId]/scheduled/route.ts`
- `app/api/messaging/conversations/[conversationId]/search/route.ts`
- `app/api/messaging/conversations/group/route.ts`
- `app/api/messaging/conversations/route.ts`
- `app/api/messaging/group-invites/[inviteId]/route.ts`
- `app/api/messaging/group-invites/route.ts`
- `app/api/messaging/preferences/route.ts`
- `app/api/messaging/premium/route.ts`
- `app/api/messaging/presence/route.ts`
- `app/api/notifications/preferences/route.ts`
- `app/api/notifications/push/config/route.ts`
- `app/api/notifications/push/subscriptions/route.ts`
- `app/api/notifications/route.ts`
- `app/api/openmind/usage/route.ts`
- `app/api/operator/claim-readiness-report/route.ts`
- `app/api/operator/operational/disputes/route.ts`
- `app/api/operator/operational/membership-expire/route.ts`
- `app/api/operator/operational/membership-renew/route.ts`
- `app/api/operator/operational/payout-corrections/route.ts`
- `app/api/operator/operational/refunds/route.ts`
- `app/api/operator/pi-listing-readiness/route.ts`
- `app/api/payments/a2u/complete/route.ts`
- `app/api/payments/a2u/create/route.ts`
- `app/api/payments/a2u/orchestration/route.ts`
- `app/api/payments/approve/route.ts`
- `app/api/payments/complete/route.ts`
- `app/api/payments/fulfill/route.ts`
- `app/api/payments/health/route.ts`
- `app/api/payments/incomplete/route.ts`
- `app/api/payments/intents/[intentId]/cancel/route.ts`
- `app/api/payments/intents/[intentId]/recover/route.ts`
- `app/api/payments/intents/[intentId]/route.ts`
- `app/api/payments/intents/[intentId]/timeline/route.ts`
- `app/api/payments/intents/route.ts`
- `app/api/payments/orders/route.ts`
- `app/api/payments/reconciliation/route.ts`
- `app/api/payments/recovery/status/route.ts`
- `app/api/payments/utility-status/route.ts`
- `app/api/pi/platform-capabilities/route.ts`
- `app/api/pi/staking/route.ts`
- `app/api/premium/access/route.ts`
- `app/api/premium/curation/collections/[collectionId]/items/route.ts`
- `app/api/premium/curation/collections/route.ts`
- `app/api/premium/subscriptions/verify/route.ts`
- `app/api/productivity/analytics/route.ts`
- `app/api/productivity/approvals/route.ts`
- `app/api/productivity/collaboration/route.ts`
- `app/api/productivity/dependencies/route.ts`
- `app/api/productivity/export/route.ts`
- `app/api/productivity/milestones/route.ts`
- `app/api/productivity/projects/route.ts`
- `app/api/productivity/recurrence/route.ts`
- `app/api/productivity/reminders/route.ts`
- `app/api/productivity/task-notes/route.ts`
- `app/api/productivity/tasks/route.ts`
- `app/api/productivity/team-analytics/route.ts`
- `app/api/productivity/workflow-runs/route.ts`
- `app/api/productivity/workflows/route.ts`
- `app/api/profile/achievements/route.ts`
- `app/api/profile/me/route.ts`
- `app/api/public/compliance-posture/route.ts`
- `app/api/public/portal-links/route.ts`
- `app/api/realtime/events/route.ts`
- `app/api/referral/attribute/route.ts`
- `app/api/referral/code/route.ts`
- `app/api/referral/status/route.ts`
- `app/api/release/beta-readiness/route.ts`
- `app/api/release/final-audit/route.ts`
- `app/api/release/readiness/route.ts`
- `app/api/reports/route.ts`
- `app/api/research/elections/assigned/route.ts`
- `app/api/research/elections/assignments/[assignmentId]/route.ts`
- `app/api/research/evidence/[evidenceId]/content/route.ts`
- `app/api/research/projects/[id]/advanced-report/route.ts`
- `app/api/research/projects/[id]/analytics/route.ts`
- `app/api/research/projects/[id]/elections/[contestId]/candidates/route.ts`
- `app/api/research/projects/[id]/elections/[contestId]/reconciliation/route.ts`
- `app/api/research/projects/[id]/elections/[contestId]/tallies/route.ts`
- `app/api/research/projects/[id]/elections/agents/route.ts`
- `app/api/research/projects/[id]/elections/route.ts`
- `app/api/research/projects/[id]/evidence/route.ts`
- `app/api/research/projects/[id]/exams/route.ts`
- `app/api/research/projects/[id]/members/[memberId]/route.ts`
- `app/api/research/projects/[id]/members/route.ts`
- `app/api/research/projects/[id]/premium-analytics/route.ts`
- `app/api/research/projects/[id]/responses/route.ts`
- `app/api/research/projects/[id]/route.ts`
- `app/api/research/projects/[id]/workspace/route.ts`
- `app/api/research/projects/route.ts`
- `app/api/research/public/[slug]/evidence/complete/route.ts`
- `app/api/research/public/[slug]/evidence/intent/route.ts`
- `app/api/research/public/[slug]/exam/route.ts`
- `app/api/research/public/[slug]/route.ts`
- `app/api/security/account-signals/route.ts`
- `app/api/social/blocks/route.ts`
- `app/api/social/challenges/route.ts`
- `app/api/social/creator/drafts/route.ts`
- `app/api/social/creator/pro-analytics/route.ts`
- `app/api/social/creator/pro-export/route.ts`
- `app/api/social/creator/route.ts`
- `app/api/social/creator/scheduled-posts/route.ts`
- `app/api/social/economy/status/route.ts`
- `app/api/social/feed/preferences/route.ts`
- `app/api/social/feed/route.ts`
- `app/api/social/follows/route.ts`
- `app/api/social/mutes/list/route.ts`
- `app/api/social/mutes/route.ts`
- `app/api/social/notifications/route.ts`
- `app/api/social/people/discover/route.ts`
- `app/api/social/polls/route.ts`
- `app/api/social/posts/[id]/archive/route.ts`
- `app/api/social/posts/[id]/attention/route.ts`
- `app/api/social/posts/[id]/comments/[commentId]/reactions/route.ts`
- `app/api/social/posts/[id]/comments/[commentId]/route.ts`
- `app/api/social/posts/[id]/comments/route.ts`
- `app/api/social/posts/[id]/curation/list/route.ts`
- `app/api/social/posts/[id]/curation/route.ts`
- `app/api/social/posts/[id]/edit/route.ts`
- `app/api/social/posts/[id]/ghpv/route.ts`
- `app/api/social/posts/[id]/ghpv/settle/route.ts`
- `app/api/social/posts/[id]/insights/route.ts`
- `app/api/social/posts/[id]/reactions/list/route.ts`
- `app/api/social/posts/[id]/reactions/route.ts`
- `app/api/social/posts/[id]/restore/route.ts`
- `app/api/social/posts/[id]/reward/route.ts`
- `app/api/social/posts/[id]/route.ts`
- `app/api/social/posts/[id]/share/route.ts`
- `app/api/social/posts/[id]/viewers/route.ts`
- `app/api/social/posts/route.ts`
- `app/api/social/presence/route.ts`
- `app/api/social/profile/[userId]/posts/route.ts`
- `app/api/social/profile/[userId]/route.ts`
- `app/api/social/reputation/intelligence/route.ts`
- `app/api/social/reputation/route.ts`
- `app/api/social/restricts/route.ts`
- `app/api/social/saves/route.ts`
- `app/api/social/search/route.ts`
- `app/api/social/short-video/route.ts`
- `app/api/social/stories/[id]/reactions/route.ts`
- `app/api/social/stories/[id]/view/route.ts`
- `app/api/social/stories/[id]/viewers/route.ts`
- `app/api/social/stories/route.ts`
- `app/api/social/tips/route.ts`
- `app/api/system/announcements/route.ts`
- `app/api/system/status/route.ts`
- `app/api/validation-key/route.ts`
- `app/api/verification/request/route.ts`
- `app/api/verification/review/route.ts`
- `app/api/webhooks/paystack/route.ts`
- `app/curation-studio/page.tsx`
- `app/error.tsx`
- `app/field/admin/evidence/page.tsx`
- `app/field/page.tsx`
- `app/field/studio/page.tsx`
- `app/join/route.ts`
- `app/layout.tsx`
- `app/loading.tsx`
- `app/not-found.tsx`
- `app/page.tsx`
- `app/portal-setup/page.tsx`
- `app/privacy/page.tsx`
- `app/productivity/page.tsx`
- `app/r/[slug]/page.tsx`
- `app/share/route.ts`
- `app/signin/callback/page.tsx`
- `app/support/page.tsx`
- `app/terms/page.tsx`

## Component inventory

- Component source files: 241
- Named exported component/module symbols: 381

| Component area | Source files |
|---|---:|
| `app-wrapper.tsx` | 1 |
| `auth` | 1 |
| `auth-loading-screen.tsx` | 1 |
| `field` | 6 |
| `ghc` | 230 |
| `legal-page.tsx` | 1 |
| `theme-provider.tsx` | 1 |

## Dependency graph findings

### Unresolved local imports

- None detected by this resolver.

### Cyclic import components

- No executable multi-file import cycles detected.

### Type-coupled source components

1. `lib/domains/create-domains.ts` ↔ `lib/domains/marketplace-domain.ts` ↔ `lib/domains/payment-domain.ts` ↔ `lib/domains/profile-domain.ts` ↔ `lib/domains/search-domain.ts`

### Client-to-server boundary suspects

- No suspect imports detected by the filename heuristic.

**Important:** client/server findings are heuristic. A filename-based scan cannot prove module safety; inspect `server-only`, transitive imports, environment access, and bundler output. Dynamic imports are listed separately and may hide additional edges.

### Non-literal dynamic imports

- `scripts/test-pass40-feed-reconciliation.mjs`: `moduleUrl.href`

## Design-system and CSS inventory

- Duplicate selector groups across stylesheets: 43

### CSS profile

| File | Bytes | Selectors | !important | Hard-coded style declarations | Unique literal colors | Foundation scoped |
|---|---:|---:|---:|---:|---:|---|
| `app/gh-design-system.css` | 9952 | 39 | 4 | 8 | 6 | Yes |
| `app/gh-executive-premium.css` | 7976 | 50 | 4 | 7 | 13 | No |
| `app/gh-experience-atlas-run681.css` | 22918 | 98 | 4 | 19 | 49 | No |
| `app/gh-experience-elite-run677.css` | 11583 | 66 | 1 | 20 | 30 | No |
| `app/gh-experience-polish.css` | 5317 | 28 | 5 | 4 | 5 | No |
| `app/gh-immersive-experience-run725.css` | 9059 | 54 | 2 | 23 | 52 | No |
| `app/gh-mainnet-experience-run684.css` | 5638 | 31 | 0 | 27 | 26 | No |
| `app/gh-premium-overhaul.css` | 12231 | 94 | 4 | 15 | 2 | No |
| `app/gh-premium-system-v3.css` | 5612 | 32 | 4 | 8 | 13 | No |
| `app/gh-product-experience-v2.css` | 8336 | 67 | 4 | 11 | 14 | No |
| `app/gh-product-wide-first-wave-run721.css` | 6167 | 15 | 3 | 0 | 25 | No |
| `app/gh-screen-refinement-run723.css` | 9502 | 40 | 3 | 12 | 46 | No |
| `app/gh-signature-stripes-run720.css` | 6472 | 21 | 1 | 1 | 48 | No |
| `app/gh-success-moment.css` | 17462 | 128 | 2 | 51 | 2 | No |
| `app/gh-unified-liquid-experience-run722.css` | 12945 | 44 | 4 | 12 | 54 | No |
| `app/gh-wallet-premium.css` | 9156 | 63 | 24 | 35 | 23 | No |
| `app/gh-world-class-run685.css` | 17373 | 76 | 5 | 41 | 59 | No |
| `app/globals.css` | 175407 | 1202 | 447 | 235 | 231 | No |

- Token source: `lib/design-system/tokens.ts`
- Foundation primitives detected: 10

### Consolidation guardrails

1. Preserve the existing Quiet Premium identity; do not infer a new palette from raw literal counts.
2. Establish semantic tokens for surface, text, border, accent, status, elevation, density, spacing, radius, motion and responsive behavior.
3. Map each legacy selector to a canonical primitive/token before changing call sites.
4. Consolidate duplicate declarations by usage and cascade impact, not by blind text replacement.
5. Keep migration opt-in by surface until visual regression checks pass; do not globally restyle all pages in one pass.
6. Test light/dark themes, reduced motion, forced colors, keyboard focus, touch targets, responsive breakpoints and long localized content.
7. Inventory CSS modules, inline styles, Tailwind utilities and runtime-injected styles in a later pass; this CSS file profile does not capture all styling sources.

## Architecture follow-up priorities

- Resolve each unresolved import and classify whether it is a true missing module or an unsupported alias/extension.
- Review every cycle for domain coupling; do not split modules until ownership and public contracts are explicit.
- Review all client-to-server suspects and all dynamic import expressions manually.
- Build route → screen → service → API → database ownership links with confidence/evidence labels.
- Assign service owners and readiness evidence; registry status alone is not proof of production readiness.
- Create a token migration map for the most-used legacy classes before broad component replacement.

## Method and limitations

- Static parser follows quoted `import`, `export ... from`, and literal `import()` statements.
- Configured `tsconfig.json` paths and common TS/JS extensions are resolved. Package imports are intentionally excluded.
- Does not evaluate conditional imports, generated modules, runtime plugin registries, framework rewrites, reflection, or computed import paths.
- SCC results describe source import cycles, not runtime execution order.
- CSS metrics are lexical heuristics; color values may be intentional illustrations, gradients or data visualizations.
- No database, provider, production, browser, build, typecheck or deployment state is changed or certified.
