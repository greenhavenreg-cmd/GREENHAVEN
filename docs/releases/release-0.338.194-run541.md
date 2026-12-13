# RUN541 — Direct voice/video calling foundation upgrade

**Package candidate:** `gh-connect@0.338.194`  
**Date:** 1 December 2026  
**Base:** RUN540 `0.338.193` review candidate  
**Scope:** Messaging direct voice/video calling, call policy, media lifecycle and operational readiness

## Implemented

- Kept the existing authenticated direct-call APIs, WebRTC peer connection, durable Supabase call-session/signaling RPCs, short-lived Coturn REST credentials and fail-closed TURN configuration.
- Added server-side relationship enforcement before call creation. Eligible pairs are accepted connections, mutual follows, or reciprocal like/superlike matches; the client cannot grant itself call eligibility.
- Corrected the caller lifecycle so the UI distinguishes outgoing ringing from secure media connection and advances only after the server records acceptance.
- Queued early ICE candidates until remote SDP is installed, preventing valid candidates arriving before SDP from being silently discarded.
- Recovered the shared incoming-call watcher after terminal calls so subsequent incoming calls are not permanently ignored.
- Started durable call authorization before requesting microphone/camera permission; permission denial now cancels the ringing call and gives actionable guidance.
- Added video camera switching where the browser/device supports `MediaStreamTrack.applyConstraints`.
- Added connected-call elapsed time, authenticated server-synced call history scoped to the signed-in participant, and a device-local fallback when the history endpoint is unavailable. Recent call outcomes and durations are visible in conversation information; the existing call-session cleanup retains terminal records for approximately 30 days.
- Tightened the compact conversation header controls so the voice/video actions remain visible on narrow screens.
- Hardened TURN configuration validation: only TURN/TURNS URIs are accepted for relay, optional STUN/STUNS values are validated, and the server-only shared secret must be at least 32 characters.
- Added an authenticated, rate-limited call-history API that returns only sessions involving the signed-in user and optionally filters the peer; profile details are projected to safe display fields.
- Added a focused RUN541 source-contract gate to prebuild and static verification.

## Important operational blocker — not falsely marked complete

The application code is now more complete, but live calls remain deliberately disabled until an operator provisions a reachable Coturn-compatible TURN service and sets these **server-side** Vercel environment variables in the target environment:

- `GH_CALLS_ENABLED=true`
- `GH_CALL_TURN_URLS=turn:...` (one or more comma-separated `turn:` / `turns:` URIs)
- `GH_CALL_TURN_SHARED_SECRET=` a random secret of at least 32 characters, identical to Coturn's `static-auth-secret`
- `GH_CALL_STUN_URLS=` optional comma-separated `stun:` / `stuns:` URIs

Do not put the shared secret in a `NEXT_PUBLIC_` variable. A Vercel Function cannot itself provide the UDP/TCP TURN relay; Coturn must run on a reachable server with the required ports, TLS certificate for `turns:` if used, and firewall rules. Configure Coturn with `use-auth-secret`, `static-auth-secret`, a realm, `fingerprint`, `stale-nonce`, and a restricted relay port range. Do not run an open relay.

The call configuration endpoint returns time-limited HMAC credentials and never returns the shared secret. The code has not provisioned a TURN host, set Vercel secrets, enabled the feature flag, or deployed anything.

## Verification

- `node scripts/check-run541-direct-calling-foundation.mjs` — **18/18 passed**.
- Existing RUN506 and RUN433 call-related source checks are retained for subsequent regression execution.
- No Supabase migration was added or applied; existing call tables/RPCs remain the data contract.
- No Vercel deployment, environment-variable mutation, Git push, or remote database operation was performed.
- Full `npm run verify:static`, dependency-backed TypeScript/Next.js build, real two-device call, mobile permission prompts, TURN relay, background incoming-call delivery and Android/Pi Browser acceptance remain unverified. The workspace's Node version is 22.16.0 while the project requires Node 24.15.0, and dependencies are not installed in this extracted workspace.

## Known remaining production requirements

1. Provision and firewall a real Coturn service (UDP and TCP listener plus TLS/TCP as needed; restrict relay ports).
2. Set and verify the server-only Vercel variables for the intended Testnet deployment while keeping Mainnet disabled.
3. Run a two-account/two-device acceptance matrix: voice, video, accept, decline, busy, timeout, permission denial, mute, camera off/on, camera flip, network switch, reconnect, and hangup from either side.
4. Add push-based incoming-call delivery if calls must ring while the app/browser is backgrounded or closed; current incoming-call discovery is authenticated foreground polling.
5. Confirm the desired call-history retention policy; the existing call-session cleanup removes terminal rows after 30 days, while local fallback history remains on the device.

This is a generated review candidate and does not replace the user-designated RUN529 source of truth unless accepted.
