# GreenHaven Testnet release boundary — RUN690

Testnet is the first-to-live environment for the shared GreenHaven product release `0.338.271`.
The source code and feature definitions are shared with Mainnet; only network configuration,
credentials, data, deployment targets and staged feature gates differ.

## Required isolation
- Separate Pi Developer Portal Testnet app and Testnet app ID.
- Separate Vercel project, Preview deployment and Testnet-only domain.
- Separate Supabase Testnet project, Storage, service-role key, database URL and migration history.
- `GH_DEPLOYMENT_PROFILE=testnet`, `PI_NETWORK=testnet`, `NEXT_PUBLIC_PI_SANDBOX=true`,
  and `VERCEL_ENV=preview` must agree. `PI_ENV=production` is the Pi SDK/API mode used by
  this application; it does not change the blockchain network.
- Never copy Testnet credentials into Mainnet or use a Mainnet wallet seed here.

## Testnet exercise policy
- Pi is the only exchange rail for Marketplace listings, purchases, seller settlement,
  listing fees and other commercial transactions.
- GHC is an earn-only reward and in-app utility balance. GHC peer transfers, tips,
  withdrawals, purchases with Pi and seller payouts remain disabled.
- GHC Curation rewards and GHC membership utility spending are enabled in Testnet.
- The one-time registration campaign targets a cumulative 100 Test Pi credit per verified
  Pi identity. Sign-in calls the idempotent reward reconciler; repeat sign-ins must not
  duplicate the campaign credit.
- The canonical Testnet apply order records migration `20261125130000_run397_testnet_registration_bonus_100_pi.sql` as `APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS`; `docs/MIGRATION_CHECKLIST.md` records remote version `20261125065113`. Treat this as historical evidence only: reconcile the live remote migration history and campaign RPC/schema before expecting the sign-in credit to succeed. The campaign credit is a Test Pi ledger reward, not an on-chain A2U transfer. No database migration is applied by this source package.
- Pi A2U Testnet requests and user-initiated guarded execution are enabled by the profile.
  `PI_EARNINGS_AUTO_EXECUTE=false` remains intentional: it disables unattended execution,
  not a user's manually initiated, authenticated payout request. Wallet authorization,
  PIN proof, executor secret, Pi Testnet credentials, funded Testnet wallet, reservation,
  idempotency and read-after-write/recovery checks remain mandatory.
- Paystack/NGN transfers and all GHC monetary settlement are disabled.

## Mainnet promotion
Mainnet must promote the same source commit and product version only after the Testnet
acceptance evidence and explicit Mainnet approval gates in `../mainnet/README.md` and
`../release-parity.json` are satisfied. Testnet success does not grant Mainnet Pi A2U,
wallet or ecosystem approval.

## Migration and reset discipline
Never run `supabase db push`, bulk replay migrations, or manually edit remote migration
history. Reconcile the dedicated Testnet remote ledger with the source inventory, rehearse
each candidate against PostgreSQL 17, back up, apply only individually approved migrations,
and verify each postflight. Test Pi has no Mainnet monetary value; anticipate resets and keep
reward, payment and recovery tests repeatable and idempotent.

## Release status
This is a source/configuration candidate, not proof that Pi Portal, Vercel, Supabase,
credentials, the 100 Test Pi campaign migration, or live Testnet transfers are configured
or verified.
