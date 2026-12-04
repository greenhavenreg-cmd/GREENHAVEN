#!/usr/bin/env node
/** RUN590 — wallet ledger reconciliation fail-closed contract. */
import assert from "node:assert/strict"
import { isWalletSnapshotReconciled } from "../lib/domains/wallet-v2.ts"

const base = { availablePlusLockedEqualsLedger: true, availableNonNegative: true, pendingNonNegative: true, ledgerNonNegative: true, unclassifiedAmount: 0 }
const cases = [
  ["all ledger invariants true", true, base],
  ["available plus locked mismatch", false, { ...base, availablePlusLockedEqualsLedger: false }],
  ["negative available balance", false, { ...base, availableNonNegative: false }],
  ["negative pending balance", false, { ...base, pendingNonNegative: false }],
  ["negative ledger balance", false, { ...base, ledgerNonNegative: false }],
  ["missing reconciliation object", false, null],
]
for (const [label, expected, reconciliation] of cases) {
  const actual = isWalletSnapshotReconciled(reconciliation ? { reconciliation } : null)
  assert.equal(actual, expected, label)
  console.log(`PASS ${label}`)
}
console.log(`RUN590 wallet reconciliation: ${cases.length}/${cases.length}`)
