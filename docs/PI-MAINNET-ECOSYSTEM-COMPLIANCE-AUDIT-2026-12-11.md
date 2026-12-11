# GreenHaven Pi Mainnet and Ecosystem Listing Compliance Audit

**Audit date:** 2026-12-11  
**Project baseline:** GreenHaven 0.338.269; local RUN681 working archive  
**Target:** Pi Mainnet  
**Scope:** Official Pi Developer Documentation and trademark guidance, source review, Vercel deployment records, and read-only Mainnet Supabase checks.

> This is a source/infrastructure audit, not Pi Core Team approval or proof that the Developer Portal checklist is complete. Portal-only items are marked unverified.

## Executive result

**GreenHaven is not yet ready to claim Pi Ecosystem Mainnet listing compliance.** Source-level Pi authentication and payment controls are present. The critical product-policy issue is that GreenHaven currently exposes GHC as a spendable and transferable payment rail alongside Pi. Pi's published Mainnet Listing Requirements say transactions must be conducted in Pi and must not support non-Pi tokens or fiat. GHC is described internally as a ledger/credit, but current marketplace and transfer flows make it spendable/transferable. This needs written clarification from Pi or a server-enforced Mainnet Pi-only transactional mode before listing.

The latest Vercel production build also failed because the secret-pattern scanner found a service-role key assignment in the Storage operations guide. GitHub PR #8 replaces the examples with hidden terminal input. It is open and awaiting CI/review; it is not merged.

## Requirements mapped to source

| Pi requirement | GreenHaven source evidence | Status |
|---|---|---|
| Official Pi SDK and initialization | `lib/pi-runtime.ts`, `lib/system-config.ts`, `app/layout.tsx` | Source present; verify live Pi Browser |
| Mainnet uses `sandbox: false` | `lib/pi-env.ts`, Mainnet profile guard | Source/config guard present; verify actual Vercel environment |
| Pi SDK is primary login | `lib/pi-runtime.ts`, `app/api/auth/pi/route.ts` | Implemented in source |
| Backend verifies access token with Pi `/v2/me` | `lib/server/economy/auth.ts` | Implemented in source |
| Frontend UID is not authorization authority | `app/api/auth/pi/route.ts`, durable identity/session stores | Implemented in source |
| U2A server-side approve/complete | `lib/server/payments/pi-api.ts`, `/api/payments/approve`, `/api/payments/complete` | Implemented; live Mainnet acceptance unverified |
| Incomplete-payment recovery | `lib/pi-runtime.ts`, `lib/pi-incomplete-payment.ts` | Implemented; live recovery unverified |
| Server API key remains server-side | Pi server helpers and secret-pattern gate | Source controls present; inspect actual Vercel scopes |
| A2U outgoing wallet approval | Mainnet payout execution flags are fail-closed | Correctly held disabled; portal approval/funding unverified |
| Pi-only transactions | Marketplace and GHC transfer/payment rails support GHC and Pi | **Listing blocker / incomplete server enforcement** |
| Avoid unnecessary external redirects | WhatsApp support/share, Facebook share, and user-supplied post links exist | Case-by-case review required |
| Distinct branding | GreenHaven assets and non-Pi-prefixed Vercel host | Preliminary source review; final visual/trademark review required |
| Minimize personal data | Pi UID/username/wallet scopes and profile/onboarding fields | Review each optional field and privacy notice for necessity; do not expose or share access tokens, UIDs or developer credentials with unrelated third parties |
| Fully functional professional app | RUN681 design system and module checks | Static checks pass; browser/device acceptance outstanding |

## Critical issue: GHC transaction rails

The source contains GHC and Pi marketplace currencies (`app/api/marketplace/listings/route.ts`, `components/ghc/marketplace-screen.tsx`), GHC marketplace order settlement (`app/api/marketplace/orders/[orderId]/pay/route.ts`), GHC user transfers (`app/api/economy/transfers/route.ts`), and other GHC-denominated payment/fee flows.

Pi's listing rule explicitly requires Pi-only transactions. We cannot assume an internal, non-blockchain GHC ledger is exempt when users can spend and transfer it. Obtain written Pi guidance. If GHC is not exempt, complete server-enforced Mainnet Pi-only restrictions across all APIs and UI surfaces; hiding buttons is insufficient. The existing `GHC_PI_ONLY_COMMERCE=1` setting is not enough until the spend, transfer, marketplace, membership, utility and payout routes listed above enforce it. Preserve Testnet behavior separately. No economy change is made in this audit because it materially changes GreenHaven's product and user balances.

## Vercel deployment and runtime findings

### Latest production build

- Project: `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`).
- Latest listed production deployment: `dpl_842xDboP2aW6E7kJFegdkoqktZwA`, state `ERROR`.
- Source: `main` commit `518d451d06cfccaca09a02b0719c00ea13120557`.
- Exact build failure: `scripts/check-secret-patterns.mjs` found one `secret-env-assignment` in `docs/SUPABASE-STORAGE-OPERATIONS.md`.
- npm emitted deprecation warnings for `isomorphic-dompurify@3.20.0`, `js-xdr@1.3.0`, `stellar-base@8.2.2`, `stellar-sdk@10.4.1`, and `eslint@9.39.5`.
- PR #8 fixes the documentation secret assignment. Dependency warnings still require compatible upgrades and Node 24.15.0 verification; do not suppress them.

The retrieved latest build record does not substantiate the reported total of 44 errors and 99 warnings. It shows one fatal build cause and the five dependency deprecations above. If 44/99 refers to another deployment or browser/runtime console, reconcile against that exact deployment ID and log export before declaring those counts fixed.

### Runtime errors on the preceding READY production deployment

Vercel's seven-day aggregation reported 16 `PGRST202` occurrences for `gh_pi_wallet_authorization_get` across wallet-authorization, identity-me, and withdrawable routes, affecting two users. It also reported one 404 for `gh_financial_release_stale_holds`.

Read-only Mainnet SQL confirmed both functions are absent from `public`; migration versions `20261116045934` and `20261112100001` are absent from `supabase_migrations.schema_migrations`. These are real schema-readiness gaps. Wallet authorization and stale-hold operations must remain fail-closed until the migrations are reviewed and explicitly approved. **No migration was applied.**

### Mainnet media storage

Read-only SQL confirmed the Mainnet `gh-media` bucket is absent and no `storage.objects` policies exist. This is consistent with private server-mediated access, but uploads are not Mainnet-ready until an operator provisions and verifies the private bucket. Do not make it public or add broad client policies.

### Supabase advisors

- Security: three INFO findings for RLS-enabled/no-policy tables (`gh_company_revenue_events`, `gh_security_events`, `gh_security_rate_limit_buckets`). These may be intentional server-only tables; do not add broad policies.
- Performance: 144 unused-index INFO findings. The new/low-traffic Mainnet database does not justify dropping indexes without workload and query-plan evidence.
- Health: no findings returned at audit time.

## Developer Portal checklist — verify directly in Pi Browser

The Developer Portal is account-scoped and cannot be read from the repository. Verify the GreenHaven Mainnet app entry:

1. A separate Mainnet app is registered from Testnet; network selection is immutable.
2. App name, English description, logo/icon, screenshots and feature claims accurately describe the live product.
3. Developer identity/KYC requirements are complete for listing submission.
4. Production URL is HTTPS, distinct/non-Pi-branded, and domain ownership is verified. Keep the required root validation file if the Portal requires it for this app.
5. Mainnet SDK configuration uses `sandbox: false`.
6. Server API key belongs to the Mainnet app and exists only in server-side environment variables.
7. App wallet is connected; Incoming Multisig Wallet is approved and connected for U2A.
8. If A2U is required, confirm explicit Outgoing Wallet approval (available only to selected Mainnet apps) and operational controls. Keep A2U execution disabled until approval and acceptance.
9. Complete a real U2A payment in Pi Browser; verify backend approval, blockchain transaction, backend completion, and entitlement delivery from provider evidence.
10. Submit for Ecosystem review only after the GHC policy issue, privacy review, external-link review and live functional checks are resolved.

## Repeatable source audit

Run `npm run audit:pi-mainnet` for a repeatable static source review. It exits non-zero while the GHC transaction-rail blocker remains and separately prints portal/device checks that cannot be verified from source. It is intentionally not part of `prebuild:checks`: a product-policy blocker should be visible and explicit, not silently turned into a compile failure or hidden behind a passing build.

## Release gates

- [ ] PR #8 CI passes and the secret-scan fix is merged through normal review.
- [ ] Resolve npm deprecations with compatible dependency upgrades and Node 24.15.0 verification.
- [ ] Review and approve the two missing Mainnet RPC migrations; rehearse against a disposable database first.
- [ ] Provision and verify the private Mainnet `gh-media` bucket through the operator procedure.
- [ ] Resolve GHC vs Pi-only listing policy in writing or implement complete server-enforced Mainnet Pi-only transactions.
- [ ] Verify KYC, app metadata, domain, app wallet, Incoming Multisig, and any Outgoing Wallet approval in the Developer Portal.
- [ ] Complete Pi Browser U2A, incomplete-payment recovery, two-account and mobile acceptance.
- [ ] Reconcile the reported 44-error/99-warning totals against the exact deployment/log export.

## Official sources

- Pi Getting Started: https://developers.minepi.com/docs/build-first-app/GettingStarted
- Pi Authentication and Access Token: https://developers.minepi.com/docs/authenticate-user/Authentication and https://developers.minepi.com/docs/authenticate-user/AccessToken
- Pi Platform API: https://developers.minepi.com/docs/api-reference/Platform
- Pi Payments: https://developers.minepi.com/docs/accept-payment/Payments
- Register Your App: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Production App Access: https://developers.minepi.com/docs/build-first-app/Production
- Launching on Mainnet: https://developers.minepi.com/docs/build-first-app/Launch
- Mainnet Listing Requirements: https://developers.minepi.com/docs/build-first-app/MainnetListing
- Pi Trademark usage and guidelines: https://minepi.com/blog/pi-trademark-usage/ and https://minepi.com/pi-trademark-guidelines
- Pi Developer Terms of Use: https://socialchain.app/developer_terms
- Pi Developer Portal update (App Configuration): https://minepi.com/blog/developer-platform-updates/
- Supabase API security: https://supabase.com/docs/guides/api/securing-your-api.md
- Supabase breaking-change changelog: https://supabase.com/changelog?types=breaking-change
