# RUN589 — Phase 3 identity, account isolation and settings closeout

Date: 2026-12-03  
Project version: `0.338.224`  
Baseline: RUN588 review candidate; accepted baseline remains RUN547.

## Engineering closeout

RUN589 completes the Phase 3 implementation sequence at the source-contract level and opens Phase 4 discovery. It does not represent production certification or a live two-account browser test.

### Session lifecycle and switching

- The server session store validates revocation, idle expiry and absolute expiry. A successful validation may slide the idle expiry, capped at the absolute expiry.
- Durable session mode re-reads the stored token hash so revocation on another application instance invalidates local cache.
- Session token rotation uses compare-and-swap; concurrent stale rotations cannot overwrite the winning token.
- Logout revokes the durable session and clears the HttpOnly session cookie. Client identity transition fencing prevents late Pi/provider responses from restoring a prior identity.
- Wallet read state now subscribes to canonical identity changes, aborts in-flight reads, clears the prior snapshot, rejects stale responses and requires a server snapshot to identify the requesting canonical user.

### Account-scoped local data audit

- Feed preferences and hidden-post state use owner-derived storage keys and only load/write after the owner identity is resolved.
- Message drafts are keyed by canonical account plus conversation ID.
- Creator post drafts are keyed by canonical account; unscoped legacy drafts are intentionally not imported into a signed-in account.
- Community and membership caches use account-oriented keys in their respective modules; each remains subject to its domain-specific server authorization.
- Wallet presentation was the additional high-risk shared provider fixed in RUN589. Other device-only preferences (theme, locale, reduced-data, sound, and layout choices) remain device-scoped by design, not account data.
- The local onboarding stamp is not used as authority to override a verified server onboarding decision. `resolveClientOnboardingStatus` returns the server decision only after verification.

### Onboarding, profile and settings

- Onboarding completion remains gated on `/api/auth/onboarding-complete` returning `identity.onboardingCompleted === true` in production; retryable failure is shown instead of a false success.
- Onboarding photo upload uses the durable media upload pipeline. Existing media upload cancellation/identity immutability checks remain in the verification chain.
- Profile presentation uses canonical public-identity hydration and sanitized public media; timeline/profile media has retry and degraded-state handling. Professional/creator presentation is surfaced through the existing profile About/showcase components.
- Settings consolidates privacy, notification, account-data and security entry points; active sessions and passkeys are separate lazy-loaded controls. Sensitive operations remain server-gated and step-up protected.

## Verification

RUN589 gate: 17/17 source-contract assertions; wallet account fence: 6/6 deterministic A/B identity assertions. Existing gates additionally cover:
- RUN588 identity lifecycle: 14/14.
- Phase 3 profile identity: 16/16.
- Phase 4 identity integration: 17/17.
- RUN562 onboarding production contract: 110/110.
- RUN440 session rotation CAS contract: 12/12.

Runtime rotation concurrency test: 7 assertions passed. Complete `npm run verify:static`: PASS. JSX safety: 1,224 files passed. Documentation hygiene: PASS. `npm run prebuild:checks` could not complete because dependencies are not installed (`typescript` module missing). Browser/device, screen-reader, real multi-account, Node 24 production build, dependency-backed typecheck/lint and performance acceptance remain open until run in the supported environment.

## Phase 3 exit status

**Implementation closeout: complete. Production acceptance: open.** The exit gate still requires real two-account end-to-end tests for delayed profile/session responses, cache isolation across all mounted domains, profile visibility and consent, session expiry/revocation, recovery, export and sensitive-operation authorization.

No production database, provider, secret, scheduler, GitHub remote or Vercel deployment was changed.
