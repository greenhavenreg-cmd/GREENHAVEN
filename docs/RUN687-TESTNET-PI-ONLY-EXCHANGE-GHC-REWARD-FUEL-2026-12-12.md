# RUN687 — Testnet Pi-only exchange; GHC reward and utility fuel

## Product policy
- Pi is the only means of exchange for paid products/services, Marketplace listings and purchases, membership upgrades, community/listing fees, and paid creator services.
- GHC is an earn-only in-app reward/utility balance. It may be consumed only by explicitly approved non-monetary in-app fuel mechanics.
- GHC is not purchasable with Pi, not transferable/tippable between users, not withdrawable or redeemable for Pi/fiat, and not payable to Marketplace sellers. Fiat bank transfers are also disabled; Pi is the only monetary exchange rail.
- Daily claims, registration bonuses, activity rewards, referrals and Curation reward distribution remain enabled on Testnet.
- Pi Testnet payment and payout request/execution paths remain available under their existing server-side authorization, consent, idempotency and operator controls. Automatic Pi payout execution remains disabled.

## Testnet profile
`GHC_PI_ONLY_COMMERCE=1`; GHC purchase, GHC tips, GHC-to-Pi withdrawal, Marketplace GHC seller payout, and Paystack bank transfer flags are false. Pi Sandbox remains true and `PI_NETWORK=testnet`.

## Scope and boundaries
This is a Testnet product-policy configuration and source guard. It does not claim Pi Core Team approval, live payment verification, database migration application, deployment, or production/Mainnet approval. Mainnet profile and its isolated database/migration history are unchanged.
