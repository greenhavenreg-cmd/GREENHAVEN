# RUN529 worklog — 2026-11-29

Implemented asset-specific internal reversal primitives and a shared server transport. GHC and PI retain independent ledger schemas, atomic units, balance locks, and service-role RPC boundaries. The transport intentionally requires domain adapters to revoke/void fulfillment before requesting a refund. No generic route, client amount authority, cross-asset conversion, live migration, or production enablement was added.

Validation in this environment is source-level only; Node 24.15.0 dependency-backed typecheck/build and disposable PostgreSQL/Testnet transaction rehearsal are still required.
