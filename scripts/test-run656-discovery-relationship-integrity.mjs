import assert from 'node:assert/strict'
import { rankDiscoveryCandidates, filterDiscoveryPool } from '../lib/discovery-ranking.ts'
import { getPersonalizedRecommendations } from '../lib/discovery-search-utils.ts'
import { createDiscoveryDomain } from '../lib/domains/discovery-domain.ts'
import { normalizeDiscoveryCandidate } from '../lib/domains/adapters/discovery-adapter.ts'
import { searchDiscoveryObjects } from '../lib/domains/adapters/multi-object-discovery.ts'
import { runUniversalSearch } from '../lib/domains/adapters/universal-search.ts'
import { deriveFriendRequestRelationshipIds } from '../lib/social/friend-request-selectors.ts'

const requestIds = deriveFriendRequestRelationshipIds([
  { id: 'out-1', fromUserId: 'viewer', toUserId: 'peer-out', fromUserName: 'Viewer', fromUserPhoto: '', createdAt: 1 },
  { id: 'out-duplicate', fromUserId: 'current-user', toUserId: 'peer-out', fromUserName: 'Viewer', fromUserPhoto: '', createdAt: 2 },
  { id: 'in-1', fromUserId: 'peer-in', toUserId: 'viewer', fromUserName: 'Peer', fromUserPhoto: '', createdAt: 3 },
  { id: 'legacy-in', fromUserId: 'legacy-peer', fromUserName: 'Legacy', fromUserPhoto: '', createdAt: 4 },
  { id: 'self', fromUserId: 'viewer', toUserId: 'viewer', fromUserName: 'Viewer', fromUserPhoto: '', createdAt: 5 },
  { id: 'placeholder', fromUserId: 'current-user', toUserId: 'current-user', fromUserName: 'Viewer', fromUserPhoto: '', createdAt: 6 },
], 'viewer')
assert.deepEqual(requestIds.outgoingFriendRequestIds, ['peer-out'], 'outgoing request IDs derive from canonical requests and deduplicate')
assert.deepEqual(requestIds.incomingFriendRequestIds, ['peer-in', 'legacy-peer'], 'incoming and legacy request IDs exclude self and placeholder identities')
assert.deepEqual(deriveFriendRequestRelationshipIds([], 'viewer'), { outgoingFriendRequestIds: [], incomingFriendRequestIds: [] }, 'empty relationship state remains safe')

const candidates = [
  { id: 'available-user', name: 'Available', age: 25, location: 'Lagos', city: 'Lagos', country: 'Nigeria', interests: ['design'], verified: true, online: false, lastSeen: 0, photo: '/available.jpg' },
  { id: 'pending-user', name: 'Pending', age: 25, location: 'Lagos', interests: ['design'], verified: true, online: false, lastSeen: 0, photo: '/pending.jpg' },
  { id: 'passed-user', name: 'Passed', age: 25, location: 'Lagos', interests: ['design'], verified: true, online: true, lastSeen: 0, photo: '/passed.jpg', profession: 'Designer', joinedAt: new Date(Date.now() - 60_000).toISOString() },
  { id: 'matched-user', name: 'Matched', age: 25, location: 'Lagos', interests: ['design'], verified: true, online: false, lastSeen: 0, photo: '/matched.jpg' },
  { id: 'blocked-user', name: 'Blocked', age: 25, location: 'Lagos', interests: ['design'], verified: true, online: false, lastSeen: 0, photo: '/blocked.jpg' },
]
const context = { selfId: 'viewer', pendingRequestIds: ['pending-user'], passedIds: ['passed-user'], matchIds: ['matched-user'], blockedIds: ['blocked-user'] }
assert.deepEqual(filterDiscoveryPool(candidates, context).map((row) => row.id), ['available-user'])
assert.deepEqual(rankDiscoveryCandidates(candidates, context).map((row) => row.id), ['available-user'])

const ageCandidates = [
  { id: 'age-peer', name: 'Age peer', age: 26, interests: [], verified: false },
  { id: 'other-age', name: 'Other age', age: 50, interests: [], verified: false },
]
assert.equal(getPersonalizedRecommendations(ageCandidates, [], '', undefined).some((bucket) => bucket.reason === 'Similar age'), false)
assert.equal(getPersonalizedRecommendations(ageCandidates, [], '', 25).some((bucket) => bucket.reason === 'Similar age'), true)
assert.equal(getPersonalizedRecommendations([{ ...ageCandidates[0], location: 'Lagos' }], [], '', undefined).some((bucket) => bucket.reason === 'From your area'), false)
const rawLocationPeer = { id: 'location-peer', displayName: 'Location Peer', city: 'Lagos', country: 'Nigeria', interests: [] }
const locationHidden = normalizeDiscoveryCandidate(rawLocationPeer, { userId: 'viewer', city: 'Lagos', locationDiscoveryEnabled: false })
const locationEnabled = normalizeDiscoveryCandidate(rawLocationPeer, { userId: 'viewer', city: 'Lagos', locationDiscoveryEnabled: true })
assert.equal(locationHidden.reasons.some((reason) => reason.code === 'location'), false, 'multi-object discovery does not use location without opt-in')
assert.equal(locationEnabled.reasons.some((reason) => reason.code === 'location'), true, 'multi-object discovery may use location after opt-in')
const serviceResults = searchDiscoveryObjects({ category: 'services', limit: 20 }, { userId: 'viewer', blockedUserIds: ['blocked-seller'] }, [], [
  { id: 'service-live', title: 'Live service', sellerId: 'seller-good', kind: 'service', status: 'active', price: 10, currency: 'GHC', category: 'Design' },
  { id: 'service-blocked', title: 'Blocked seller service', sellerId: 'blocked-seller', kind: 'service', status: 'active', price: 5, currency: 'GHC' },
  { id: 'service-inactive', title: 'Inactive service', sellerId: 'seller-good', kind: 'service', status: 'paused', price: 5, currency: 'GHC' },
])
assert.equal(serviceResults.ok && serviceResults.source === 'server', true, 'Discovery services can use the authoritative Marketplace API source')
assert.deepEqual(serviceResults.ok ? serviceResults.data.map((row) => row.id) : [], ['service-live'], 'blocked sellers and inactive listings are excluded from services discovery')
const universalServices = runUniversalSearch({ q: 'design', category: 'services', limit: 20 }, { userId: 'viewer', blockedUserIds: ['blocked-seller'] }, [], [
  { id: 'service-live', title: 'Design support', sellerId: 'seller-good', kind: 'service', status: 'active', price: 10, currency: 'GHC', category: 'Design' },
  { id: 'service-blocked', title: 'Design blocked', sellerId: 'blocked-seller', kind: 'service', status: 'active', price: 5, currency: 'GHC' },
])
assert.equal(universalServices.ok && universalServices.data.some((hit) => hit.id === 'service-live'), true, 'Universal Search uses server-supplied active Marketplace services')
assert.equal(universalServices.ok && universalServices.data.some((hit) => hit.id === 'service-blocked'), false, 'Universal Search suppresses services from blocked sellers')

const baseProfile = { displayName: 'Viewer', age: 25, gender: 'other', city: 'Lagos', country: 'Nigeria', bio: '', primaryMode: 'friendship', interests: ['design'], photos: [], coverPhoto: null, status: '', profession: '', bornDate: '', hometown: '', education: '', verified: false, onboarded: true, createdAt: Date.now() }
const domain = createDiscoveryDomain({
  currentUserId: 'viewer',
  getCandidates: () => [
    ...candidates,
    { id: 'new-user', name: 'New member', age: 32, location: 'Lagos', interests: ['design'], verified: false, online: false, lastSeen: 0, photo: '/new.jpg', joinedAt: new Date(Date.now() - 60_000).toISOString() },
    { id: 'nearby-user', name: 'Nearby', age: 32, location: 'Lagos', interests: [], verified: false, online: false, lastSeen: 0, photo: '/nearby.jpg', distance: 2 },
  ],
  getProfile: () => baseProfile,
  getBlockedUsers: () => ['blocked-user'],
  getMutedUsers: () => [],
  getFollowingIds: () => [],
  getFriendIds: () => [],
  getMatchIds: () => ['matched-user'],
  getPendingRequestIds: () => ['pending-user'],
  getPassedUserIds: () => ['passed-user'],
  locationDiscoveryEnabled: () => false,
  getLocationRadius: () => 5,
})
assert.equal(domain.nearby().length, 0, 'nearby is fail-closed without explicit location opt-in')
const optedInNearby = createDiscoveryDomain({
  currentUserId: 'viewer', getCandidates: () => [{ id: 'nearby', name: 'Nearby', age: 30, location: 'Lagos, Nigeria', interests: [], verified: false, online: false, lastSeen: 0, photo: '/nearby.jpg', distance: 3 }],
  getProfile: () => baseProfile, getBlockedUsers: () => [], getFollowingIds: () => [], getFriendIds: () => [],
  locationDiscoveryEnabled: () => true, getLocationRadius: () => 5,
})
assert.equal(optedInNearby.nearby(20).length, 1, 'nearby uses the persisted location radius and requested limit')
assert.equal(domain.communities().length, 0, 'person profiles must never be fabricated as community entities')
assert.equal(domain.recommended({ locationEnabled: true }).some((row) => row.candidate.id === 'pending-user'), false, 'request-level location flag cannot bypass pending suppression')
assert.equal(domain.recommended().some((row) => row.candidate.id === 'passed-user'), false, 'durably passed candidates are suppressed from recommendations')
assert.equal(domain.newUsers().some((row) => row.id === 'passed-user'), false, 'passed candidates are suppressed from new-user suggestions')
assert.equal(domain.online().some((row) => row.id === 'passed-user'), false, 'passed candidates are suppressed from online suggestions')
assert.equal(domain.verified().some((row) => row.id === 'passed-user'), false, 'passed candidates are suppressed from verified suggestions')
assert.equal(domain.professionals().some((row) => row.id === 'passed-user'), false, 'passed candidates are suppressed from professional suggestions')
assert.equal(domain.recommended({ locationEnabled: true }).some((row) => row.reasons.includes('From your area')), false, 'request-level signal cannot grant location ranking')
assert.equal(domain.newUsers().some((row) => row.id === 'new-user'), true, 'ISO joinedAt is parsed for new-member discovery')
console.log('RUN656 discovery / relationship runtime tests: PASS')
