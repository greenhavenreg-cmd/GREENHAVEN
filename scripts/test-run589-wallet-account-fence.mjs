#!/usr/bin/env node
/** RUN589 — deterministic wallet snapshot account-binding regression. */
import { isWalletSnapshotForIdentity, isWalletSnapshotReconciled } from '../lib/domains/wallet-v2.ts'
const checks = [
  ['account A snapshot is accepted for account A', isWalletSnapshotForIdentity({ userId: 'gh-user-a' }, 'gh-user-a')],
  ['account A snapshot is rejected for account B', !isWalletSnapshotForIdentity({ userId: 'gh-user-a' }, 'gh-user-b')],
  ['account B snapshot is rejected for account A', !isWalletSnapshotForIdentity({ userId: 'gh-user-b' }, 'gh-user-a')],
  ['missing snapshot identity is rejected', !isWalletSnapshotForIdentity({ userId: '' }, 'gh-user-a')],
  ['missing active identity is rejected', !isWalletSnapshotForIdentity({ userId: 'gh-user-a' }, null)],
  ['whitespace-normalized exact identity is accepted', isWalletSnapshotForIdentity({ userId: ' gh-user-a ' }, 'gh-user-a')],
  ['fully reconciled ledger snapshot is displayable', isWalletSnapshotReconciled({ reconciliation: { availablePlusLockedEqualsLedger: true, availableNonNegative: true, pendingNonNegative: true, ledgerNonNegative: true, unclassifiedAmount: 0 } })],
  ['available-versus-ledger mismatch is rejected', !isWalletSnapshotReconciled({ reconciliation: { availablePlusLockedEqualsLedger: false, availableNonNegative: true, pendingNonNegative: true, ledgerNonNegative: true, unclassifiedAmount: 0 } })],
  ['negative available invariant is rejected', !isWalletSnapshotReconciled({ reconciliation: { availablePlusLockedEqualsLedger: true, availableNonNegative: false, pendingNonNegative: true, ledgerNonNegative: true, unclassifiedAmount: 0 } })],
  ['negative pending invariant is rejected', !isWalletSnapshotReconciled({ reconciliation: { availablePlusLockedEqualsLedger: true, availableNonNegative: true, pendingNonNegative: false, ledgerNonNegative: true, unclassifiedAmount: 0 } })],
  ['negative ledger invariant is rejected', !isWalletSnapshotReconciled({ reconciliation: { availablePlusLockedEqualsLedger: true, availableNonNegative: true, pendingNonNegative: true, ledgerNonNegative: false, unclassifiedAmount: 0 } })],
  ['missing reconciliation data is rejected', !isWalletSnapshotReconciled(null)],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`RUN589 wallet account fence: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
