# GreenHaven Pi Mainnet and Ecosystem Listing Compliance Audit

**Audit date:** 2026-12-11  
**Project baseline:** GreenHaven 0.338.269, local RUN681 Atlas experience archive  
**Pi network target:** Mainnet  
**Scope:** Current official Pi Developer Documentation, Mainnet Listing Requirements, Pi trademark guidance, source-code review, current Vercel deployment records, and read-only Mainnet Supabase checks.

> This is a source and infrastructure audit, not a Pi Core Team approval or a completed Developer Portal checklist. Portal-only items are explicitly marked unverified.

## Executive result

**Not ready to claim Pi Ecosystem Mainnet listing compliance.** The official Pi listing criteria require a fully functional app, Pi authentication, Pi-only transactions, minimal necessary data collection, and an experience that meaningfully operates within the Pi ecosystem. GreenHaven's source contains strong Pi identity and payment controls, but the current Mainnet product still exposes GHC as a spendable/transferable transaction rail alongside Pi. This is a material listing-policy conflict until Pi confirms that the GHC internal ledger is exempt, or the Mainnet listing mode is changed to Pi-only transactional flows.

The latest Vercel production build also failed because the repository secret-pattern scanner detected a service-role key assignment in the Storage operations guide. A narrow GitHub PR (#8) replaces those examples with hidden terminal input. No production promotion or database mutation was made.

## Pi requirements mapped to GreenHaven

| Requirement | Source evidence | Audit status |
|---|---|---|
| Official Pi SDK loaded in production | `lib/pi-runtime.ts`, `lib/system-config.ts`, `app/layout.tsx` | Source implementation present; verify in real Pi Browser |
| `Pi.init` before SDK calls; Mainnet sandbox disabled | `lib/pi-runtime.ts`, `lib/pi-env.ts`, Mainnet profile guard | Source/config guard present; verify actual Vercel Mainnet env and portal URL |
| Pi authentication is the primary identity | `lib/pi-runtime.ts`, `app/api/auth/pi/route.ts` | Implemented in source |
| Backend verifies the returned access token with Pi `/v2/me` | `lib/server/economy/auth.ts` | Implemented in source |
| Do not trust frontend UID/username as authorization | `app/api/auth/pi/route.ts`, durable identity/session stores | Implemented in source |
| Server-side U2A payment approval and completion | `lib/server/payments/pi-api.ts`, `/api/payments/approve`, `/api/payments/complete` | Implemented in source; live Mainnet payment acceptance unverified |
| Incomplete-payment recovery | `lib/pi-runtime.ts`, `lib/pi-incomplete-payment.ts` | Implemented in source; live recovery acceptance unverified |
| Server API key and wallet seed remain server-side | Server-only Pi API helpers and secret-pattern gate | Source controls present; Vercel secret scopes require operator review |
| A2U outgoing wallet approval | Mainnet execution flags are fail-closed in the Mainnet profile | Correctly held disabled; portal approval/funding unverified |
| Pi-only transactions | Marketplace and GHC transfer/payment rails support GHC and Pi | **Listing blocker / incomplete server enforcement** |
| Avoid unnecessary external redirects | WhatsApp support/share, Facebook share, and user-supplied post links exist | Case-by-case review required; keep external navigation limited and explicit |
| Distinct branding; no misleading Pi affiliation | GreenHaven logo/assets and non-Pi-prefixed Vercel host | Preliminary source review; final visual/trademark review required |
| Minimize personal data | Pi UID/username/wallet scopes are used; profile/onboarding flows exist | Review every optional field and privacy notice against current necessity; do not expose or share access tokens, UIDs or developer credentials with unrelated third parties |
| Fully functional professional app | RUN681 design system and module checks | Static experience checks pass; device/Pi Browser acceptance remains outstanding |

## Critical listing-policy issue: GHC transaction rails

The Mainnet Vercel environment currently sets `GHC_PI_ONLY_COMMERCE=1` and `NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE=1`, but the source does not consistently enforce that setting. The helper is used for listing/community fee selection and readiness reporting, while the canonical GHC spend RPC, GHC peer-transfer/transfer-request routes, marketplace listing create/browse and order create/pay routes, membership activation, utility spend, and seller payout intake do not all enforce the flag. The production setting therefore does not yet make the whole product Pi-only.

The current Mainnet product source includes:

- Marketplace listing currencies `GHC` and `PI` (`app/api/marketplace/listings/route.ts`, `components/ghc/marketplace-screen.tsx`).
- Marketplace order settlement through GHC ledger as well as Pi (`app/api/marketplace/orders/[orderId]/pay/route.ts`).
- GHC user-to-user transfers (`app/api/economy/transfers/route.ts`).
- GHC payment requests, membership payment, community fees, and other GHC-denominated utility flows.

Pi's published Mainnet Listing Requirements state that transactions must be conducted in Pi and that non-Pi tokens or fiat currencies must not be supported. GreenHaven describes GHC as an internal ledger/credit, but it is also spendable and transferable in product flows. That means we cannot safely classify it as a non-transactional badge or score without a written interpretation from Pi.

**Required resolution before Ecosystem listing:** obtain written Pi guidance on whether GreenHaven's GHC internal ledger qualifies as a prohibited non-Pi token/currency. If not exempt, implement a server-enforced Mainnet Pi-only transactional mode across all relevant APIs and UI surfaces; do not rely on hiding GHC buttons in the browser. Preserve Testnet functionality separately. No such economy change is made in this audit because it would materially change GreenHaven's product and user balances.

## Current Mainnet Vercel environment (read-only)

The `greenhaven` Production environment reports:

- Correct network posture: `PI_NETWORK=mainnet`, `NEXT_PUBLIC_PI_NETWORK=mainnet`, `PI_ENV=production`, `NEXT_PUBLIC_PI_SANDBOX=false`, `PI_PLATFORM_API_URL=https://api.minepi.com`, and `NEXT_PUBLIC_REQUIRE_PI_BROWSER=true`.
- Production app host variables point to `https://greenhaven-mauve.vercel.app`; `NEXT_PUBLIC_PI_PRODUCTION_HOSTS` contains `greenhaven-mauve.vercel.app`. Confirm that this exact host matches the registered Mainnet app URL in the Developer Portal.
- `GHC_PI_ONLY_COMMERCE=1` and `NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE=1`; however, source-level enforcement is incomplete as described above.
- A2U is correctly held disabled: `PI_A2U_ENABLED=0`, `PI_A2U_MAINNET_APPROVED=0`, and `PI_A2U_OUTGOING_WALLET_APPROVED=0`. GHC withdrawals, tips, marketplace GHC payouts and GHC purchase are also disabled by their production flags.
- The public Pi client ID and Supabase URL/anon key are present. The environment readback did not provide verifiable non-empty values for sensitive slots including `PI_API_KEY`, `PI_SERVER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `GHC_AUTH_JWT_SECRET`, `SUPABASE_JWT_SECRET`, and `DOMAIN_VALIDATION_KEY`. Treat these as **unverified**, not confirmed configured; check the actual values directly in Vercel without sharing them in chat. No secrets were displayed or changed.
- `DOMAIN_VALIDATION_KEY` has an environment slot, but the readback was empty and this archive contains no `public/validation-key.txt`. Verify the exact portal-issued validation file at the registered domain root.

## Current production deployment and runtime findings

### Latest production build

- Vercel project: `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`).
- Latest listed production deployment: `dpl_842xDboP2aW6E7kJFegdkoqktZwA`.
- Source: `main` commit `518d451d06cfccaca09a02b0719c00ea13120557`.
- Deployment state: `ERROR`.
- Exact build failure: `scripts/check-secret-patterns.mjs` found one `secret-env-assignment` in `docs/SUPABASE-STORAGE-OPERATIONS.md`.
- The same build emitted npm deprecation warnings for `isomorphic-dompurify@3.20.0`, `js-xdr@1.3.0`, `stellar-base@8.2.2`, `stellar-sdk@10.4.1`, and `eslint@9.39.5`.
- PR #8 fixes the documented secret assignment. It is open and awaiting CI/review; it is not merged.

The retrieved build event stream did not substantiate the reported total of 44 errors and 99 warnings. The visible fatal build cause is one secret-scan failure; the five package deprecations are distinct warnings. If the 44/99 totals refer to a different deployment or a browser/runtime console report, reconcile against that exact deployment ID and log export before declaring them fixed.

### Runtime errors on the last READY production deployment

Vercel's seven-day runtime error aggregation reported 16 occurrences of `PGRST202` for `gh_pi_wallet_authorization_get` across `/api/identity/wallet-authorization`, `/api/identity/me`, and `/api/economy/earnings/withdrawable`, affecting two users. It also reported one 404 for `gh_financial_release_stale_holds` from the stale-hold reaper.

A read-only query against Mainnet project `zvxymzwahfafeuyxvpzz` confirmed both functions are absent from `public`. The corresponding migration versions (`20261116045934` and `20261112100001`) are not present in `supabase_migrations.schema_migrations`. These are genuine schema readiness gaps, not harmless frontend warnings. The wallet authorization and stale-hold features must remain fail-closed until the migrations are reviewed and explicitly approved for application. **No migration was applied.**

### Mainnet media storage

A read-only query confirmed the Mainnet `gh-media` bucket is still absent and there are no `storage.objects` policies. This is consistent with the private server-mediated design, but media uploads cannot be considered Mainnet-ready until the private bucket is provisioned and verified by an operator. Do not make it public or add broad client Storage policies. This is Storage API configuration, not permission to apply SQL migrations.

### Supabase advisor findings

- Security advisor: three `INFO` findings for RLS-enabled tables with no policies (`gh_company_revenue_events`, `gh_security_events`, `gh_security_rate_limit_buckets`). These may be intentional server-only tables; preserve deny-by-default access and verify server access patterns rather than adding broad policies.
- Performance advisor: 144 unused-index findings. These are not evidence that indexes should be dropped; the Mainnet database is new/low-traffic and indexes may protect future high-volume query paths. Do not remove without query-plan and workload evidence.
- Health advisor: no findings returned at audit time.

## Developer Portal checks that must be completed by the app owner

The Developer Portal is account-scoped and its checklist cannot be read from this repository or public documentation. Verify each item directly in the GreenHaven Mainnet app entry:

1. Mainnet app is a separate registered app from Testnet; the selected network is immutable after registration.
2. App name, English description, icon/logo, screenshots, and feature descriptions accurately represent the live product.
3. Developer identity/KYC requirements are completed for the listing submission.
4. Production app URL is HTTPS, uses a distinct non-Pi brand/domain, and is verified as owned by the developer. This archive does not contain `public/validation-key.txt`; confirm that the exact portal-issued key is served at the registered domain root and remains available for re-checks. If it is missing, add only the key supplied by the Portal—never invent a value.
5. Pi SDK Mainnet configuration uses `sandbox: false` in the deployed production environment.
6. Server API key is present only in server-side environment variables and corresponds to the Mainnet app.
7. App wallet is connected; Incoming Multisig Wallet is approved and connected for U2A payments.
8. If A2U is required, confirm GreenHaven has explicit Outgoing Wallet approval (available only to selected Mainnet apps) and adequate operational controls. Keep A2U execution disabled until approval and acceptance.
9. Complete a real U2A payment in Pi Browser and verify backend approval, blockchain transaction, backend completion, and entitlement delivery from the provider receipt.
10. Review the current Portal **App Configuration** section (the Portal interface was redesigned in October 2026), including domain, API keys, app wallet, payments and privacy information.
11. Submit the app for Ecosystem review only after the GHC policy question, privacy/data minimization review, external-link review, and live functional checks are resolved.

## Repeatable source audit

Run `npm run audit:pi-mainnet` for a repeatable static source review. It exits non-zero while the GHC transaction-rail blocker remains and separately prints portal/device checks that cannot be verified from source. It is intentionally not part of `prebuild:checks`: a product-policy blocker should be visible and explicit, not silently turned into a compile failure or hidden behind a passing build.

## Repeatable source audit

Run `npm run audit:pi-mainnet` for a repeatable static source review. It currently reports **7 PASS, 7 BLOCKER, 5 MANUAL** and exits non-zero while the GHC transaction-rail enforcement gaps remain. It is intentionally not part of `prebuild:checks`: a product-policy blocker should be visible and explicit, not silently turned into a compile failure or hidden behind a passing build.

## Release gates

- [ ] PR #8 CI passes and the secret-scan fix is merged through the normal review path.
- [ ] Resolve npm package deprecation warnings with compatible dependency upgrades and Node 24.15.0 verification; do not suppress npm warnings.
- [ ] Review and approve the two missing Mainnet RPC migrations; rehearse against a disposable database before any Mainnet application.
- [ ] Provision and verify the private Mainnet `gh-media` bucket through the operator procedure.
- [ ] Resolve the GHC vs Pi-only listing policy conflict in writing or implement a complete server-side Mainnet Pi-only mode.
- [ ] Verify Mainnet app metadata, KYC, domain, app wallet, Incoming Multisig approval, and any Outgoing Wallet approval in the Developer Portal.
- [ ] Complete Pi Browser U2A, incomplete-payment recovery, two-account, and mobile acceptance tests.
- [ ] Reconcile the user's 44-error/99-warning report against the exact deployment/log export.

## Official sources consulted

- Pi Developer Documentation — Getting Started: https://developers.minepi.com/docs/build-first-app/GettingStarted
- Pi Authentication and access-token verification: https://developers.minepi.com/docs/authenticate-user/Authentication and https://developers.minepi.com/docs/authenticate-user/AccessToken
- Pi Platform API: https://developers.minepi.com/docs/api-reference/Platform
- Pi Payments: https://developers.minepi.com/docs/accept-payment/Payments
- Pi Register Your App: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Pi Production App Access: https://developers.minepi.com/docs/build-first-app/Production
- Pi Launching on Mainnet: https://developers.minepi.com/docs/build-first-app/Launch
- Pi Mainnet Listing Requirements: https://developers.minepi.com/docs/build-first-app/MainnetListing
- Pi Trademark Usage: https://minepi.com/blog/pi-trademark-usage/ and https://minepi.com/pi-trademark-guidelines
- Pi Developer Terms of Use: https://socialchain.app/developer_terms
- Pi Developer Portal update (App Configuration): https://minepi.com/blog/developer-platform-updates/
- Pi Developer Terms of Use: https://socialchain.app/developer_terms
- Pi Developer Portal update (App Configuration): https://minepi.com/blog/developer-platform-updates/
- Supabase current API security guide: https://supabase.com/docs/guides/api/securing-your-api.md
- Supabase changelog: https://supabase.com/changelog?types=breaking-change


## RUN684 follow-up — 2026-12-11

RUN684 adds a separate Mainnet release-boundary directory at `release/mainnet/` with a Mainnet-only `.env.example`, release contract, migration review and migration plan. The repository root `.env.example` remains the Testnet project's template. The app source tree is still shared, and the 276 historical SQL files remain in the canonical source directory; this is not yet a fully split Mainnet repository. The 124 unmatched live Mainnet migration-history records prevent safe pruning or reconstruction of a standalone Mainnet migration directory.

### Atomic marketplace enforcement

- Mainnet order creation now calls `gh_marketplace_order_create_pi_reserved`.
- The new Mainnet-only SQL function locks the authoritative listing row with `FOR UPDATE`, requires `currency='PI'`, rejects idempotent replay of legacy non-Pi orders, and delegates to existing reservation RPCs while retaining the transaction lock.
- If the optional variant reservation RPC is absent, the Mainnet wrapper returns `VARIANT_CHECKOUT_NOT_READY`; it does not fall back to an unsafe legacy stock path.
- Mainnet listing creation, public listing reads, listing-fee selection and payment/recovery are Pi-only.
- The new SQL migration is not applied. It is classified `MAINNET_ONLY` and `HOLD_FOR_DISPOSABLE_PG17_REHEARSAL`; the generated Testnet apply order explicitly excludes it.

### Remaining Pi listing blockers

This change addresses the marketplace order reservation race only. It does **not** prove the entire app is Pi-only: other GHC transfer, request, utility, membership, rewards, payout and internal-ledger paths still require an end-to-end source review and explicit policy decision. The RUN682 Pi audit remains non-zero until every transactional path is verified and any prohibited GHC rail is server-disabled or Pi has provided a written exemption.

### Live migration history

A read-only query on the dedicated Mainnet project returned 126 history rows. Two versions map to exact auth-control-plane source migrations in this package (`20261211030857`, `20261211164113`); 124 remain unmatched. Do not replay, repair or bulk-apply migration history. The RUN684 migration remains pending until all history rows are reconciled and the new SQL passes PostgreSQL 17 concurrency and ACL acceptance.

### Verification boundary

RUN684 focused static checks pass. The Node 24.15.x full dependency-backed typecheck, lint and production build, disposable PostgreSQL concurrency rehearsal, real Pi Browser acceptance, and Developer Portal checks are not certified by this addendum.
