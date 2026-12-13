# RUN588 — Phase 3 identity lifecycle implementation start

Date: 2026-12-03  
Status: first identity-integrity increment; Phase 3 remains in progress.

## Implemented

- `IdentityService.beginTransition()` issues a monotonically increasing auth-attempt token.
- `IdentityService.isCurrentTransition()` allows async auth flows to verify that their attempt still owns the identity transition.
- `setFromPi()` accepts an optional `transitionId`; stale responses are ignored before identity mutation.
- `PiAuthProvider.initialize()` begins a fenced identity transition and passes the token to App Studio, official Pi and SDKLite identity updates. It checks the token before committing authenticated state after asynchronous boundaries.
- `signOut()` now clears `IdentityService`, which increments the generation and invalidates pending responses before local auth state is reset. It also requests `POST /api/auth/logout` with the session cookie so the server can revoke the durable GreenHaven session and clear its HttpOnly cookie; network/revocation uncertainty is surfaced to the user. Pi global provider authorization is not revoked.
- The identity lifecycle runtime test now covers stale attempt rejection, successful current attempt, and stale response rejection after logout.

## Preserved security rules

- A Pi UID is not a GreenHaven canonical user ID.
- Production identity still requires server verification and a durable canonical mapping.
- A new account mapping must not inherit a previous account's access token or labels.
- Profile hydration remains constrained to the currently verified canonical account.
- The onboarding gate remains fail-closed until server identity is verified; client-side identity flags do not complete onboarding.

## Remaining Phase 3 work

1. Trace all auth/session refresh, expiry, revocation, logout and account-switch paths through API handlers and cookie/session persistence.
2. Audit account-scoped caches and local stores (feed, cart, drafts, notifications, messaging and profile) for reset/re-key guarantees.
3. Add integration tests for delayed profile/session responses, two-account switching and logout during each authentication provider path.
4. Trace onboarding step persistence, photo upload ownership, retry/skip semantics and server completion to DB/RPC authority.
5. Reconstruct profile read/write/privacy/media flows only after API/data authorization traces and negative cross-account tests are complete.

No database schema, token format, provider contract, PIN policy or onboarding required-field rule changed. No production account data was modified.
