# Environment variable policy

`.env.example` is the canonical variable inventory. Each variable must appear
exactly once. `NEXT_PUBLIC_*` variables are browser-visible and must never
contain secrets. All other variables are server-only unless code review proves
otherwise. Blank values are placeholders for deployment-specific credentials.
Do not invent URLs, client IDs, fee amounts, keys, passwords or private seeds.

Vercel Testnet deployment scope: Preview, Git branch `testnet`.
Keep Pi SDK Sandbox enabled and `PI_NETWORK=testnet`. Preserve enabled Testnet
feature gates; retain the Testnet-only backend/database fences. Keep Paystack
transfers disabled.

## Direct voice/video calling — operator-gated

Live direct calls remain disabled by default. To enable a Testnet trial, provision a reachable Coturn TURN relay first, then configure these values as **server-only** Vercel environment variables for the intended environment:

- `GH_CALLS_ENABLED=true`
- `GH_CALL_TURN_URLS=turn:relay.example.net:3478?transport=udp` (comma-separated TURN/TURNS URLs)
- `GH_CALL_TURN_SHARED_SECRET=` random secret of at least 32 characters, matching Coturn `static-auth-secret`
- `GH_CALL_STUN_URLS=` optional comma-separated STUN/STUNS URLs

Never use `NEXT_PUBLIC_` for the TURN shared secret. Vercel Functions do not host the TURN media relay; Coturn must run on a separate reachable server with firewall rules and a restricted relay port range. Configure Coturn with `use-auth-secret`, `static-auth-secret`, `realm`, `fingerprint` and `stale-nonce`; do not expose an open relay. The API issues one-hour HMAC credentials and does not disclose the shared secret.

Keep `GH_CALLS_ENABLED=false` until the relay is reachable and voice/video calls pass a two-account, two-device Testnet acceptance run. Current incoming-call discovery uses authenticated foreground polling; background/closed-app ringing requires a separate push-notification delivery setup.
