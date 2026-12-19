# GreenHaven Mainnet release boundary — RUN733

Mainnet is the production promotion target for the same GreenHaven product release `0.338.285`
and the same source commit tested first on Testnet. Do not maintain a separate Mainnet feature
branch or independently implement product functionality.

## Required isolation
- A separately registered Pi Developer Portal Mainnet app and app ID.
- The current candidate's recorded Mainnet Supabase project is `zvxymzwahfafeuyxvpzz`.
- The recorded Mainnet production domain is `https://greenhaven-mauve.vercel.app`.
- Dedicated Vercel Production project and Mainnet domain.
- Dedicated Mainnet Supabase project, Storage, service-role credentials, database URL and
  independent migration history.
- New Mainnet-only secrets and wallets. Never reuse Testnet credentials.
- `GH_DEPLOYMENT_PROFILE=mainnet`, `PI_NETWORK=mainnet`,
  `NEXT_PUBLIC_PI_SANDBOX=false`, and `VERCEL_ENV=production` must agree.

## Promotion requirements
A Mainnet deployment is permitted only after the exact candidate source commit and product
version have passed the Testnet release gates, including functional acceptance, authorization
and security checks, financial ledger invariants, concurrency/idempotency, payment completion,
refunds, payout recovery, PostgreSQL 17 migration rehearsal, monitoring, privacy review and
operator readiness. A named human approver must authorize the promotion. There is no automatic
Testnet-to-Mainnet deployment or automatic feature unlock.

## Staged feature activation
All product capabilities exist in the shared source tree, but Mainnet capabilities remain
individually gated:
- Pi authentication and read-oriented/social services can be promoted after their gates pass.
- Pi U2A commerce is enabled only after payment approval/completion, refund and reconciliation
  tests, and Pi ecosystem review.
- Pi A2U remains disabled until the separate Mainnet app and outgoing wallet are approved,
  funded and verified. Testnet A2U success is not Mainnet authorization.
- The Testnet 100 Pi registration campaign is disabled on Mainnet. Any Mainnet reward campaign
  requires its own funding, policy, budget, abuse controls and explicit approval.
- GHC Curation rewards and GHC membership utility spending remain disabled until their specific
  Mainnet policy/compliance and funding approvals are recorded. Mainnet's Pi-only transaction
  requirement must be assessed against the actual transaction semantics; calling GHC an
  in-app utility does not itself establish compliance.
- Marketplace listings, listing fees, purchases and seller settlement use Pi only.
- GHC transfer, tip, withdrawal and seller-payout rails remain disabled.
- Pi earnings withdrawal requests, reservation creation, A2U execution, legacy GHC-to-Pi settlement, and operator settlement transitions are all disabled on Mainnet. The Mainnet withdrawable-balance endpoint returns a zeroed disabled snapshot without querying the earnings ledger or wallet-authorization RPC.

## Migration boundary
The live Mainnet ledger contains 127 rows. Comparing deployed SQL SHA-256 values with the current 279 migration SQL files found zero byte-exact source matches, seven normalized SQL-text candidates (all with different raw SHA-256 values), and 120 rows with no normalized-content candidate. All 127 rows remain unresolved for exact source/commit/effect provenance. Do not map or replay any row based on a filename or normalized text alone. The RUN684 Mainnet-only atomic checkout migration remains `REVIEW_REQUIRED_NOT_APPROVED` and must not be applied until PostgreSQL 17 rehearsal, concurrency testing and explicit approval pass. Never run `supabase db push` or bulk replay migrations.

## Release status
This is a source/configuration candidate, not proof of Pi Portal approval, Mainnet wallet
approval, Vercel deployment, database readiness, or production release authorization.
