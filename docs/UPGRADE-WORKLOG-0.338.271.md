# Upgrade worklog — RUN690 (`0.338.271`)

## Scope implemented

RUN690 consolidates the supplied RUN685 Mainnet and RUN688 Testnet project archives into one shared product source tree, then strengthens the Testnet-first release path. The release identity is synchronized across package.json, package-lock.json, the in-app release marker, release-parity contract, Mainnet release contract and verified source manifest.

The work adds a 41-assertion Testnet release-readiness contract, a strict read-only Testnet Preview deployment preflight, and synthetic positive/negative tests for wrong network, wrong Supabase project and public exposure of server-only credentials. Both the prebuild and static verification pipelines now include the release-parity, RUN690 readiness and strict preflight test gates.

The Testnet profile remains Pi Sandbox/Testnet, with Pi as the only commercial exchange rail; GHC Curation, activity rewards, registration campaign and membership utility are enabled. GHC transfers, tips, withdrawals and seller settlement remain disabled. Manual Testnet A2U is separately guarded; unattended automatic execution remains off. Mainnet A2U, GHC campaigns and GHC membership utility remain independently gated.

## Inherited platform safeguards retained

The shared application retains server-authoritative identity, durable wallet snapshots, transaction single-flight/idempotency, account-switch fencing, pair advisory lock, locationDiscoveryEnabled consent boundary, transactional outbox, notification delivery recovery, marketplace row-lock/price authority, payment completion recovery, and strict separation of PI and GHC assets.

No new direct balance mutation, client-side financial authority, automatic migration, or automatic Mainnet promotion was introduced.

## Verification and release status

Source-only verification includes RUN690 readiness, shared release parity, deployment preflight, Testnet profile and payment rails, Mainnet boundary/isolation, payout defaults, experience contracts and regression checks. The ordered prebuild suite discovers 641 checks in dry-run mode. The full CI run, TypeScript typecheck, lint, production build, Playwright, PostgreSQL 17 integration/concurrency, and live Pi Browser acceptance remain required.

This is a source-only review candidate, not a deployed release. The available local runtime is Node 22.16.0; the project requires Node 24.15.0. Testnet database history and held migrations require operator reconciliation and individual approval. Mainnet remains NOT APPROVED.

## Required runtime

Node.js 24.15.0 (`.nvmrc` and `engines.node`).

## External actions

No GitHub push, Vercel deployment, Pi Developer Portal update, Supabase connection or mutation, migration application, wallet funding, reward credit, A2U payout or Mainnet promotion was performed.
