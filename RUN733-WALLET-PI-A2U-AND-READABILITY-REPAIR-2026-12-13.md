# RUN733 — Wallet Pi A2U scope recovery and readability repair

## Evidence reviewed
- The supplied 94.7-second screen recording reaches the Review step after amount entry, PIN confirmation and payout authorization.
- The visible provider diagnostic is `PI_PAYMENT_HTTP_401_MISSING_SCOPE` during the A2U create-payment attempt.
- The UI reports that the withdrawal failed before Pi sent anything and that the reservation was returned to Available.
- The current server worker treats a Pi 401 create-payment rejection as a definite pre-provider rejection and releases only the unstarted reservation through its existing guarded recovery path. It does not mark a payout paid.
- Pi's current Advanced Payments documentation says A2U is available on Testnet and uses the app's server API key. Pi's platform error is consistent with the recipient `wallet_address` permission not being recognized for the app identity used by the server request. A mismatched Testnet client ID / server API key / app wallet configuration is a second operational possibility; secrets must be checked in Vercel without copying them into source or chat.

## Source changes
- When a released A2U create attempt reports `MISSING_SCOPE`, the withdrawal sheet now marks its local authorization as stale, clears the PIN proof and returns to the amount/consent stage.
- The user-facing message explains the wallet-address permission requirement, that no Pi was sent and the reservation was returned, and that the Testnet Client ID, Server API Key and app wallet must belong to the same Testnet Developer Portal app.
- Wallet and withdrawal-sheet muted text contrast is strengthened in light and dark themes; low-contrast surface borders and alert wrapping are improved. Overrides are scoped to the wallet only.
- Existing Testnet-only server gate remains in place. No Mainnet enablement, migration, live database mutation, wallet seed, API key or financial-ledger change is included.

## Important operational dependency
This source patch cannot grant Pi permission or correct Vercel secrets. In the Testnet Vercel Preview environment, verify that `NEXT_PUBLIC_PI_CLIENT_ID`, `PI_API_KEY` (or `PI_SERVER_API_KEY`), and `PI_WALLET_PRIVATE_SEED` belong to the same Pi Testnet Developer Portal app/wallet. Do not reveal their values. Reauthorize `wallet_address` from that exact Testnet app in Pi Browser after confirming the configuration. Do not copy Testnet credentials into Production or the Mainnet Vercel project.

## Validation limits
Static source-contract check and existing wallet/A2U checks are required. A real payout cannot be certified from source inspection: it requires a correctly configured Testnet app, a funded Testnet app wallet, a real recipient consent, and a successful Pi provider round trip. No Mainnet test or transaction is authorized.
