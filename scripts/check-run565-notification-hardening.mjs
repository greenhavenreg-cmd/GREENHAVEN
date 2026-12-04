#!/usr/bin/env node
/** RUN565 notification-system second-pass surgical hardening contract. */
import { readFileSync, existsSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const bell = read('components/ghc/notification-bell.tsx')
const unified = read('app/api/notifications/route.ts')
const social = read('app/api/social/notifications/route.ts')
const economy = read('app/api/economy/notifications/route.ts')
const economyStore = read('lib/server/economy/notifications.ts')
const announcements = read('app/api/system/announcements/route.ts')
const pushClient = read('lib/notification-push-client.ts')
const delivery = read('lib/notification-delivery.ts')
const worker = read('public/sw.js')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const groups = [
  ['CompleteEconomyMarkAll', [
    bell.includes('/api/economy/notifications/read-all'),
    !bell.includes('legacyEconomyIds'),
    read('app/api/economy/notifications/read-all/route.ts').includes('markAllGhcNotificationsRead'),
    read('app/api/economy/notifications/read-all/route.ts').includes('resolveAuthenticatedUser'),
    read('app/api/economy/notifications/read-all/route.ts').includes('enforceUserMutationRateLimit'),
    bell.includes('results.some((response) => !response || !response.ok)'),
    bell.includes('mark-all-failed'),
    bell.includes('markAllInFlightRef.current'),
    bell.includes('refresh()'),
    read('docs/RUN565-NOTIFICATION-SECOND-PASS-HARDENING-2026-12-02.md').includes('/api/economy/notifications/read-all'),
  ]],
  ['UnifiedReadBoundary', [
    unified.includes('unified-notifications-read:${auth.userId}'),
    unified.includes('checkRateLimit'),
    unified.includes('INVALID_CURSOR'),
    unified.includes('beforeCreatedAt && !beforeId'),
    unified.includes('privateNoStore'),
    unified.includes('resolveAuthenticatedUser'),
    unified.includes('listUnifiedNotifications'),
    unified.includes('unifiedUnreadCount'),
    unified.includes('readBoundedJson'),
    unified.includes('markUnifiedNotificationsRead'),
  ]],
  ['SocialReadBoundary', [
    social.includes('social-notifications-read:${auth.userId}'),
    social.includes('checkRateLimit'),
    social.includes('beforeCreatedAt && !beforeId'),
    social.includes('Date.parse(beforeCreatedAt) > Date.now()'),
    social.includes('rawBody') && social.includes('Array.isArray(rawBody)'),
    social.includes('INVALID_NOTIFICATION_IDS'),
    social.includes('body.action === "mark_all_read"'),
    social.includes('markSocialNotificationsRead'),
    social.includes('Clients cannot create social notifications'),
    social.includes('no-store, private'),
  ]],
  ['EconomyPaginationAndBounds', [
    economy.includes('economy-notifications-read:${auth.userId}'),
    economy.includes('Math.min(100, Math.max(1, Math.floor(rawLimit)))'),
    economy.includes('beforeCreatedAt && !beforeId'),
    economy.includes('INVALID_CURSOR'),
    economy.includes('beforeCreatedAt, beforeId'),
    economyStore.includes('order", "created_at.desc,id.desc"'),
    economyStore.includes('params.set("or"'),
    economyStore.includes('createdAt === cursorTime && n.id < opts!.beforeId!'),
    economy.includes('private, no-store'),
    economy.includes('listGhcNotificationsChecked'),
  ]],
  ['AnnouncementSafetyAndCompleteness', [
    announcements.includes('system-announcements-read:${auth.userId}'),
    announcements.includes('system-announcements-read-write:${auth.userId}'),
    announcements.includes('MARK_ALL_PAGE_SIZE = 500'),
    announcements.includes('MARK_ALL_MAX = 10_000'),
    announcements.includes('Range: `${offset}-${offset + MARK_ALL_PAGE_SIZE - 1}`'),
    announcements.includes('ANNOUNCEMENT_MARK_ALL_LIMIT'),
    announcements.includes('rawBody') && announcements.includes('Array.isArray(rawBody)'),
    announcements.includes('INVALID_IDS'),
    announcements.includes('private, no-store'),
    announcements.includes('resolution=merge-duplicates,return=minimal'),
  ]],
  ['PushRegistrationRecovery', [
    pushClient.includes('getSubscription()'),
    pushClient.includes('const existingSubscription ='),
    pushClient.includes('existingSubscription || await ready.pushManager.subscribe'),
    pushClient.includes('if (!existingSubscription) await subscription.unsubscribe()'),
    pushClient.includes('REMOTE_PUSH_NOT_ENABLED'),
    pushClient.includes('explicit user gesture'),
    delivery.includes('subscriptionManagementPresent: true'),
    delivery.includes('providerSenderPresent: true'),
    delivery.includes('status: "activation_required"'),
    read('app/api/notifications/push/subscriptions/route.ts').includes('await checkWebPushWorkerReady()') && read('app/api/notifications/push/subscriptions/route.ts').includes('remoteDeliveryEnabled: config.ready'),
  ]],
  ['ServiceWorkerSafety', [
    worker.includes('greenhaven-v'),
    worker.includes('greenhaven-public-static'),
    worker.includes('name !== CACHE_NAME'),
    worker.includes('request.mode === "navigate"'),
    worker.includes('isApiRequest(url.pathname)'),
    worker.includes('Cache-Control'),
    worker.includes('const title = "GreenHaven"'),
    worker.includes('body: "You have a new notification"'),
    worker.includes('let sameOrigin = false'),
    worker.includes('candidate.origin === self.location.origin'),
  ]],
  ['ExactUnreadCount', [
    bell.includes('/api/notifications?countOnly=1'),
    bell.includes('unifiedCountRes?.ok'),
    bell.includes('unifiedCountData.ok === true'),
    bell.includes('Number.isSafeInteger(unifiedCountData.unreadCount)'),
    bell.includes('exactUnifiedUnread !== null'),
    bell.includes('exactUnifiedUnread + announcementUnread'),
    bell.includes('loadedDurableUnread'),
    bell.includes('The unified projection is canonical for social + economy'),
    bell.includes('durableIds = new Set(durableById.keys())'),
    bell.includes('localUnreadOnly'),
  ]],
  ['ReleaseAndRegressionIntegrity', [
    /^0\.338\.\d+$/.test(pkg.version) && Number(pkg.version.split(".")[2]) >= 224, lock.version === pkg.version, lock.packages?.['']?.version === pkg.version,
    read('lib/app-release.ts').includes(pkg.version),
    existsSync('docs/RUN565-NOTIFICATION-SECOND-PASS-HARDENING-2026-12-02.md'),
    existsSync('docs/UPGRADE-WORKLOG-0.338.218.md'),
    read('docs/SOURCE_OF_TRUTH.md').includes('Authoritative user-supplied baseline') && read('docs/SOURCE_OF_TRUTH.md').includes('RUN624'),
    read('docs/PROJECT_TRUTH.md').includes('RUN565'),
    read('VERIFIED_MANIFEST.txt').includes(`project_version=${pkg.version}`),
    read('package.json').includes('check:run565-notification-hardening'),
  ]],
]
let failed = 0
for (const [area, controls] of groups) {
  if (controls.length !== 10) throw new Error(`${area}: expected 10 controls`)
  controls.forEach((ok, i) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${area}: ${i + 1}`); if (!ok) failed++ })
}
console.log(`RUN565 notification second-pass hardening: ${groups.length * 10 - failed}/${groups.length * 10} controls passed.`)
if (failed) process.exit(1)
