# RUN701 — GreenHaven Premium Pi Subscription (Testnet)

## Registered service

- Service ID: `631`
- Slug: `greenhaven-7s39`
- Name: `GreenHaven Premium`
- Price: `100000000` stroops (10 Test-Pi) per Developer Portal month
- Period: `2629746` seconds
- Trial: `86400` seconds
- Portal approval length: `1` (stored service metadata; not the subscriber's allowance)
- Merchant: `GAIAOM7A4LEYPB6D6X6ZVA5GDYAZKGOWA3COIJY7A52ACBS4IEVBKSUF`
- Network: Pi Testnet
- Subscription contract: `CCUF75B6W3HRJTJD6O7OXNI72HGJ7DERZ5MUNOMFMSK23ME5GUIKPFYV`

## Implemented in this candidate

- Added a Pi Browser subscription purchase card to the existing Membership screen.
- Checks the live on-chain service details against Service 631 before opening the wallet.
- Simulates the subscribe call before requesting a signature.
- Uses five pre-approved future periods, calculated from the Testnet v1 approval window and the one-day trial. The Developer Portal `approve_periods=1` is not reused as the subscriber allowance.
- Polls the transaction and preserves pending transaction hashes in the UI rather than prompting a duplicate payment.
- Adds a server-side verification endpoint that checks the successful Testnet transaction, its source wallet, the subscription contract and `subscribe` invocation before persisting the Premium entitlement.
- Adds a forward-only migration for the verified subscriber wallet address.
- Switches the Premium entitlement resolver to Service 631. Service 630 remains historical and is not accepted for new Premium grants.
- Existing Free/VIP/VVIP membership entitlements remain separate and unchanged.

## Operational constraints / not yet enabled

- Automatic renewals are **not enabled** in this archive. Pi requires the merchant to call `process` at least once per billing period. Server-side scheduled processing requires the merchant wallet secret seed (`PI_MERCHANT_SECRET`) stored as a Vercel Secret, never in source control or client code. This candidate deliberately does not run a renewal worker without that secret and a reviewed scheduling/sequence-number strategy.
- Subscriber self-service actions (extend approval, toggle auto-renew, cancel) and paid-renewal reconciliation are not yet wired into the screen.
- The verification route intentionally fails closed if Pi Testnet does not expose enough decoded operation data to prove the `subscribe` call. No client-supplied status can grant Premium.
- Apply the included Supabase migration to the **Testnet** project before enabling checkout. No migration, Vercel deployment, or GitHub push was performed by this archive build.

## Verification

Run:

```bash
node scripts/check-run701-pi-subscription-service-631.mjs
```

The check validates the Service 631 binding, transaction-verification guardrails, subscription simulation/polling and migration presence. It is a source-level check, not a live Pi transaction or deployed integration test.
