# RUN587 — Phase 3 identity, onboarding, profile and settings entry audit

Date: 2026-12-03  
Status: preparation baseline only; no authentication or account data behavior changed in RUN587.

## Current runtime authority

- `components/ghc/app.tsx` owns the mounted application shell and renders the onboarding gate before authenticated app surfaces.
- `resolveUiOnboardingGate` in `lib/onboarding-local.ts` requires `serverVerified` before it can return `complete` or `required`. An unverified/hydrating identity remains `unknown`; unavailable identity remains a distinct failure state.
- `IdentityService` in `lib/identity/identity-service.ts` is the client identity/session facade. It exposes identity reads and subscription; account changes must not inherit prior account credentials or labels.
- `components/ghc/onboarding.tsx` owns the current first-session experience and profile-enrichment flow. It is not the authority for server identity verification.
- `components/ghc/profile-screen.tsx` owns the profile presentation/editing surface; `components/ghc/settings.tsx` owns settings and account controls. Their domain/API contracts must be traced before consolidation.

## Initial API entrypoint map (source discovery; authorization still requires deep tracing)

| Concern | Source route(s) | Owning UI/service entry |
|---|---|---|
| Pi identity bridge | `app/api/auth/pi/route.ts` | `IdentityService`; app shell identity lifecycle |
| Current session / logout | `app/api/auth/session/route.ts`, `app/api/auth/logout/route.ts` | `IdentityService`; app shell |
| Onboarding completion | `app/api/auth/onboarding-complete/route.ts` | `Onboarding`; `completeOnboarding` context action |
| Session inventory/revocation | `app/api/auth/sessions/route.ts`, `app/api/auth/sessions/[sessionId]/revoke/route.ts`, `app/api/auth/sessions/revoke-others/route.ts` | Settings/session panels |
| Step-up and passkeys | `app/api/auth/step-up/route.ts`, `app/api/auth/webauthn/**/route.ts` | Settings, passkeys and sensitive-action flows |
| Identity PIN and recovery | `app/api/identity/withdrawal-pin/route.ts`, `app/api/identity/pin-recovery/route.ts`, `app/api/security/account-signals/route.ts` | Security/PIN panels |
| Own profile | `app/api/profile/me/route.ts` | `ProfileScreen`; profile context actions |
| Public profile | `app/api/social/profile/[userId]/route.ts`, `app/api/social/profile/[userId]/posts/route.ts` | Profile preview and social profile surfaces |
| Account export/lifecycle | `app/api/account/export/route.ts`, `app/api/account/lifecycle/route.ts` | Settings/account controls |
| Durable media | `app/api/media/route.ts`, `app/api/media/direct-upload-intent/route.ts`, `app/api/media/direct-upload-complete/route.ts`, `app/api/media/[id]/content/route.ts`, `app/api/media/[id]/signed-url/route.ts` | Onboarding/profile media helpers and durable media facade |
| User preferences | `app/api/notifications/preferences/route.ts`, `app/api/messaging/preferences/route.ts` | Settings and messaging preferences |

These routes are candidate entrypoints identified by source paths, not a claim that each is called by every listed UI or that their current authorization is complete. Phase 3 must trace the concrete callers, shared guards, RPC/table effects and negative ownership cases before changing behavior.

## Existing onboarding journey

1. **Splash** — short brand/loading transition.
2. **Welcome** — four ecosystem introduction panels with an explicit “Enter GreenHaven” early-exit path.
3. **Step 1: Profile** — optional name, birth date, gender, structured location and bio. Age-related feature eligibility remains independently enforced at feature boundaries.
4. **Step 2: Mode and connection intent** — optional primary mode and connection-intent choices.
5. **Step 3: Interests** — optional interests.
6. **Step 4: Photos** — optional avatar/profile photos with upload validation and durable media upload.
7. **Step 5: Ready** — final profile patch, then server-confirmed `completeOnboarding`.

Each step persists before advancing. Failed persistence leaves the user in the flow with a retryable error. “Skip for now”/early entry attempts to save the accumulated patch and calls `completeOnboarding`; the UI must not treat a local stamp as proof of server completion.

## Phase 3 architecture work packages

### A. Identity lifecycle and account switching
- Map sign-in, identity bridge, session verification, token refresh/rotation, logout, expiry, account switching and session recovery.
- Trace each identity field from server response to `IdentityService`, profile context and local caches.
- Verify that old-account state, credentials, notification badges, cart, feed preferences and profile data are cleared or re-keyed on identity change.
- Preserve fail-closed handling for unknown/unavailable identity states.

### B. Onboarding reliability and consent
- Trace every field to API/schema/database authority, retention and visibility controls.
- Verify server-side age and feature eligibility independently of optional onboarding values.
- Audit photo upload validation, durable URL ownership, orphan cleanup and account-scoped persistence.
- Make progress/retry/skip semantics explicit and ensure server confirmation is the only completion authority.
- Review consent copy and data-minimization requirements before collecting optional profile details.

### C. Profile identity and reputation
- Map profile read/write routes, media, privacy, visibility, reputation and creator/community facets.
- Separate public identity from private account/security metadata.
- Preserve ownership checks and server-side authorization for all profile mutations.

### D. Settings and security controls
- Inventory passkeys, PIN, recovery, sessions, privacy, notifications, account-data export/deletion and linked identity settings.
- Trace each control to its API and persistence authority; distinguish device-only preferences from server-synced settings.
- Verify destructive action confirmation, audit trail, recovery and cross-account isolation.

## Phase 3 acceptance gates

- A route → component → API → service → table/RPC map for identity, onboarding, profile and settings.
- A documented identity state machine with explicit unknown, unavailable, required, complete, expired and switching states.
- Negative cross-account tests for stale profile/cache/session leakage.
- Server-authoritative onboarding completion and retry tests.
- Privacy/data-classification matrix for all profile fields and account controls.
- Keyboard, screen-reader, reduced-motion and mobile viewport acceptance for onboarding/profile/settings.
- Supported Node 24 build, typecheck, lint and browser/device tests.

## Non-goals for the preparation increment

RUN587 does not change sign-in providers, token/session cryptography, PIN rules, account deletion semantics, profile schema, onboarding required fields, consent requirements or database migrations. Those require the Phase 3 route/data/security trace and dedicated negative tests first.
