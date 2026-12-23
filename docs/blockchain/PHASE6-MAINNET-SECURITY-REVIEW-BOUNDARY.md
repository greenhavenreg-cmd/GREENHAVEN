# Phase 6 — Mainnet security and operational review boundary

**Date:** 2026-12-23  
**Environment:** Mainnet only  
**Review branch:** `phase6-security-review-mainnet-20261223`  
**Base:** `main`

## Purpose

This is the Mainnet companion record for Phase 6. It defines the evidence required to review Mainnet independently. It does not port Testnet implementation or configuration into Mainnet.

## Mainnet review posture

Mainnet review must use the `main` branch, the `greenhaven` Production Vercel project, the dedicated Mainnet Supabase project and independently provisioned Pi Mainnet configuration. Do not use Testnet credentials, RPC endpoints, passphrases, contract IDs, sandbox flags, fixtures, database identifiers or test data.

The previously identified historical migration reconciliation blocker remains unresolved (127 unmatched migration-history rows in the prior audit). Until that history is reconciled against authoritative source and live database evidence, Mainnet schema release and deployment remain blocked. Mainnet payout, withdrawal, GHC and Paystack rails remain fail-closed pending their separate approvals.

## Phase 6 review checklist

1. **Source and branch integrity:** record exact `main` commit, branch divergence and release candidate; do not merge Testnet wholesale.
2. **Environment identity:** prove production deployment, Pi Mainnet network identity and Mainnet Supabase project identity independently. Missing Mainnet values must fail closed, never fall back to Testnet.
3. **Secrets and signing:** verify secret ownership, least privilege, rotation, auditability and absence of secrets in client bundles, logs, commits and preview configuration. No secret values belong in this report.
4. **Payments and financial controls:** verify server-side payment proof, replay protection, idempotency, authorization and reconciliation. Keep all payout/withdrawal and other gated money movement disabled until explicitly approved.
5. **Database and migrations:** reconcile historical migration files and applied migration records, inspect RLS and service-role boundaries, backup/restore and rollback evidence. The 127-row discrepancy is a release blocker, not a warning to bypass.
6. **Application security:** inspect authentication, authorization, rate limiting, input validation, file/media access, private profile/message access, webhook verification, dependency and supply-chain posture.
7. **Operational readiness:** verify monitoring, alerting, incident ownership, runbooks, backups, recovery objectives, deployment rollback and post-deploy smoke tests.
8. **Independent review:** obtain a qualified reviewer for any smart-contract source/bytecode and financial state machine before deployment. Phase 5 Testnet governance/reputation experiments are not Mainnet scope.

## Prohibited changes in this review

- No Testnet RPC URL, passphrase, credential, contract address or sandbox setting.
- No Testnet Supabase project ID, service-role key, migration history, fixtures or experimental records.
- No enabling of payouts, withdrawals, GHC or Paystack.
- No Mainnet migration execution, schema mutation, production deployment or feature activation from this documentation-only review.

## Status

**Phase 6 started — Mainnet review boundary and acceptance checklist recorded. Not passed.** No fresh live production configuration, database, migration or operational evidence has been collected in this documentation-only change. The historical migration reconciliation blocker remains in force.
