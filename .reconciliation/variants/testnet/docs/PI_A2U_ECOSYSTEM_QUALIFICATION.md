# Pi A2U Ecosystem Qualification — GreenHaven

**Network register:** Pi Testnet only  
**Documented Core Team guidance recorded by GreenHaven:** five completed A2U payments to five distinct Pioneers with fully passed KYC  
**GreenHaven owner-requested operational buffer:** eleven (11) independently verified, completed A2U payments per network  
**Important:** the 11-payment target is GreenHaven's operating target, not a claim that Pi publishes a universal 11-payment listing rule.

## Objective

Maintain an auditable record of genuine Pi App-to-User payments. The existing project record captures five successfully completed Testnet A2U payments to five distinct Pioneers whose **fully passed KYC** status has been independently checked by an authorized operator. GreenHaven is setting a higher operational target of 11 verified payments to provide additional evidence and resilience.

The public Mainnet listing material separately documents Mainnet outgoing-wallet approval. It does not, by itself, establish that every listing review uses the five-payment Core Team guidance or GreenHaven's 11-payment operating target.

## What counts

A transaction is counted only after the server independently retrieves the provider payment by its existing payment ID and verifies all of the following:

- `direction = app_to_user`
- the payment belongs to the correct Pi network (Testnet in this register)
- `user_uid` matches the attested Pioneer Pi app-specific UID
- amount is positive and valid
- provider transaction ID equals the operator-supplied txid
- Pi reports transaction verification (`transaction_verified` or `transaction.verified`)
- Pi reports `developer_completed = true`
- payment is not cancelled or user-cancelled
- provider `to_address` exactly matches the same Pioneer's active, server-verified GreenHaven Pi wallet authorization address
- GreenHaven A2U metadata contains `direction=a2u` and a non-empty `payoutRequestId`
- the recipient has a prior `fully_passed` KYC attestation
- provider payment ID and txid have not already been counted

The provider destination is cross-checked against the wallet address bound to that same Pi UID. The database stores the verified destination alongside the receipt. At least five distinct KYC-attested recipients remain required for the documented five-recipient evidence baseline. Multiple genuine payments to an already attested recipient may count toward GreenHaven's 11-payment operating target, but never duplicate payment IDs or txids.

The RUN730 source-only proposal removes the existing one-payment-per-recipient uniqueness constraint while preserving the KYC recipient foreign key, unique provider payment ID, unique txid, Testnet network/direction checks, provider verification booleans, private RLS, and service-role-only RPC permissions. It is not in the executable migrations directory and has not been applied.

## KYC evidence boundary

The app's Pi authentication/Platform API integration does not provide a verified full-KYC status field that this implementation can safely consume. An authorized GreenHaven operator must inspect the official Pi KYC app and attest that the Pioneer shows **KYC passed / fully approved**. Tentative approval, pending review, and unverified self-assertions do not qualify.

Only a non-sensitive internal evidence reference is stored. Do not upload ID documents, KYC screenshots, names, phone numbers, or other identity documents into GreenHaven's qualification register.

## Operations

1. Deploy the matching source release to the Testnet Preview environment only after the exact-candidate Node 24.15.0 checks pass.
2. Review the original qualification migration and RUN730 proposal against the live Testnet history. Apply neither automatically. Run the proposal against a disposable PostgreSQL 17 copy first, including duplicate, multi-payment, RLS/ACL, concurrency and rollback tests.
3. Confirm the Testnet A2U API key, app-wallet seed, outgoing-wallet funding and existing A2U execution gates. The register does not fund or create payments.
4. Open `/admin/a2u-qualification` as an authenticated operator with `GHC_A2U_ADMIN_KEY` and the operator identifier.
5. Attest each Pioneer only after verifying fully passed KYC in the official Pi KYC app and verifying that their GreenHaven Pi UID mapping is correct.
6. Execute genuine A2U payments through GreenHaven's existing A2U workflows. The register's payment action is read-only: it calls `getPayment` and records evidence only after provider verification.
7. Re-read and record existing completed payment IDs and txids. Confirm at least five distinct KYC-attested recipients for the baseline and eleven completed transactions for GreenHaven's Testnet operating target.
8. Preserve provider IDs, txids, timestamps, operator identifiers and the Pi Developer Portal evidence for the Core Team review.

## Mainnet separation

- Mainnet A2U remains disabled until Pi approves the Mainnet app's Outgoing Wallet and Mainnet-specific schema, authorization, payment execution, migration provenance, and release checks are separately reviewed.
- The Testnet qualification register and its migrations are Testnet-only. Do not copy or apply them to Mainnet.
- GreenHaven's Mainnet operational target is also 11 verified A2U payments, but it cannot begin until the Mainnet outgoing wallet is approved and a separate Mainnet A2U implementation is approved and deployed.
- Testnet transactions never count toward Mainnet; Mainnet transactions never count toward Testnet.

## Live evidence snapshot — 2026-12-13

- Testnet has 9 paid payout rows with provider payment ID, txid, provider verification timestamp, A2U direction, Testnet network, verified transaction flag, bound A2U metadata, matching txid and matching recipient destination; these rows cover five distinct recipients.
- The separate qualification register still has zero recorded transactions and zero operator KYC attestations. The nine payout rows must be re-read from Pi and individually recorded after KYC attestation; they are not automatically qualified.
- Six active Testnet wallet authorizations were observed. Five have a wallet address and address-verification timestamp; one active record has no address and no address-verification timestamp and must remain under review.
- Mainnet currently lacks the Testnet A2U qualification and wallet-authorization tables; no Mainnet A2U qualification transactions are recorded.

## Safety boundaries

- No A2U payment is created, submitted, completed, cancelled, or retried by the qualification register.
- No failed, uncertain, pending, cancelled, unverified or duplicate payment counts.
- The register does not mark any GreenHaven wallet balance or payout request as paid.
- No Mainnet A2U flag is enabled before explicit Pi outgoing-wallet approval and a separately approved Mainnet implementation.
- Eleven payments are an owner-requested operating target, not a guarantee of ecosystem listing approval.

## Verification status

Source checks validate the operator gate, identity binding, KYC attestation boundary, provider receipt checks, duplicate prevention, RLS and service-role-only RPC grants. RUN730 adds a separate multi-payment-per-recipient proposal and structural acceptance check. Database execution, disposable PostgreSQL 17 rehearsal, Testnet deployment, live provider re-verification, operator KYC attestations and completion of the 11-payment target remain outstanding.
