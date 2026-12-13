import assert from 'node:assert/strict'

const eventBridge = await import('../lib/server/economy/store-event-bridge.ts')
const registry = await import('../lib/domains/service-registry.ts')

const received = []
eventBridge.registerGhcStoreEventSink((event) => received.push(event))
const event = { userId: 'member-a', type: 'GHC_SENT', payload: { amount: 4 }, referenceId: 'ref-a' }
eventBridge.publishGhcStoreEvent(event)
assert.deepEqual(received, [event], 'event bridge forwards the complete event envelope')
eventBridge.registerGhcStoreEventSink(() => { throw new Error('optional mirror unavailable') })
assert.doesNotThrow(() => eventBridge.publishGhcStoreEvent(event), 'optional event mirror failures must not escape')
eventBridge.registerGhcStoreEventSink(null)
assert.doesNotThrow(() => eventBridge.publishGhcStoreEvent(event), 'unregistered event mirror is a safe no-op')

const services = { feed: { marker: 'session-feed' }, economy: { marker: 'session-economy' } }
registry.bindDomainServiceRegistry(services)
assert.equal(registry.getBoundDomainServices(), services, 'registry returns the bound session object')
registry.bindDomainServiceRegistry(null)
assert.equal(registry.getBoundDomainServices(), null, 'registry clears on session teardown')

console.log('PASS economy event bridge forwards, isolates failures and supports teardown')
console.log('PASS domain service registry binds and clears session-scoped services')
console.log('RUN586 architecture bridge runtime tests: 2/2 passed')
