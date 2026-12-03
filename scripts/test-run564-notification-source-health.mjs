import assert from 'node:assert/strict'
import { summarizeNotificationSources } from '../lib/notification-source-health.ts'
const healthy = { unified: true, social: true, economy: true, announcements: true }
const none = { unified: false, social: false, economy: false, announcements: false }
assert.deepEqual(summarizeNotificationSources(healthy), { available: 4, total: 4, failed: [], state: 'healthy' })
assert.deepEqual(summarizeNotificationSources(none), { available: 0, total: 4, failed: ['unified','social','economy','announcements'], state: 'unavailable' })
for (const key of Object.keys(healthy)) {
  const partial = { ...healthy, [key]: false }
  const result = summarizeNotificationSources(partial)
  assert.equal(result.available, 3)
  assert.equal(result.state, 'partial')
  assert.deepEqual(result.failed, [key])
}
assert.equal(summarizeNotificationSources({ ...healthy, social: false, economy: false }).available, 2)
assert.equal(summarizeNotificationSources({ ...healthy, social: false, economy: false }).state, 'partial')
assert.equal(summarizeNotificationSources({ ...healthy, unified: false, social: false, economy: false }).state, 'partial')
assert.equal(summarizeNotificationSources({ ...healthy, announcements: false }).failed[0], 'announcements')
assert.equal(summarizeNotificationSources(healthy).failed.length, 0)
assert.equal(summarizeNotificationSources(none).failed.length, 4)
assert.equal(summarizeNotificationSources(healthy).total, 4)
assert.equal(summarizeNotificationSources(none).available, 0)
assert.equal(summarizeNotificationSources({ ...healthy, unified: false }).available + summarizeNotificationSources({ ...healthy, unified: false }).failed.length, 4)
console.log('RUN564 notification source-health runtime: 15/15 invariants passed.')
