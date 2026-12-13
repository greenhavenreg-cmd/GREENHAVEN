import assert from 'node:assert/strict'
import { makeNotificationHistoryCursor } from '../lib/notification-history.ts'

const exact = '2026-12-02T19:21:43.123456+00:00'
const exactCursor = makeNotificationHistoryCursor({ id: 'social_abc123', cursorCreatedAt: exact, createdAt: 1796240000000 }, 'cursorCreatedAt')
assert.equal(exactCursor?.beforeCreatedAt, exact, 'sub-millisecond database timestamp is preserved exactly')
assert.equal(exactCursor?.beforeId, 'social_abc123', 'stable ID tie-breaker is preserved')
const numericCursor = makeNotificationHistoryCursor({ id: 'memory_abc123', createdAt: 1796240000000 }, 'createdAt')
assert.equal(numericCursor?.beforeCreatedAt, new Date(1796240000000).toISOString(), 'in-memory numeric timestamp fallback remains supported')
assert.equal(makeNotificationHistoryCursor({ id: 'bad_timestamp', createdAt: 'not-a-date' }, 'createdAt'), null, 'invalid timestamps fail closed')
assert.equal(makeNotificationHistoryCursor({ createdAt: exact }, 'createdAt'), null, 'rows without stable IDs fail closed')
assert.equal(makeNotificationHistoryCursor({ id: 'null_timestamp', createdAt: null }, 'createdAt'), null, 'null timestamps do not coerce to epoch zero')
assert.equal(makeNotificationHistoryCursor(undefined, 'createdAt'), null, 'missing rows fail closed')
console.log('RUN566 history cursor runtime invariants: 6/6 passed')
