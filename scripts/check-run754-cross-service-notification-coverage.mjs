import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const domain = read('lib/domains/notification-domain.ts')
const targets = read('lib/notification-targets.ts')
const center = read('lib/notification-center.ts')
const attention = read('lib/unified-attention.ts')
const catalog = read('lib/realtime/domain-event-catalog.ts')
const bell = read('components/ghc/notification-bell.tsx')
const pkg = JSON.parse(read('package.json'))
const deepLinkTests = read('scripts/test-run289-notification-deep-links.mjs')
const bucketTests = read('scripts/test-run754-notification-buckets.mjs')
const checks = [
  ['private messages route to their conversation', domain.includes('case "MESSAGE_CREATED"') && domain.includes('conversationId: p.conversationId || p.threadId')],
  ['group chat messages route to the group conversation', domain.includes('isGroupMessage') && domain.includes('groupId: p.groupId || p.communityId')],
  ['community invitations route to the invitation area', domain.includes('case "COMMUNITY_INVITED"') && domain.includes('section: "group-request"')],
  ['community join outcomes create notifications', domain.includes('case "COMMUNITY_JOIN_APPROVED"') && domain.includes('case "COMMUNITY_INVITE_DECLINED"')],
  ['community announcements, events, polls and roles notify users', domain.includes('case "COMMUNITY_ANNOUNCEMENT"') && domain.includes('case "COMMUNITY_EVENT"') && domain.includes('case "COMMUNITY_POLL"') && domain.includes('case "COMMUNITY_ROLE_CHANGED"')],
  ['post comments and replies open the exact post thread', domain.includes('case "COMMENT_CREATED"') && domain.includes('commentId: p.commentId') && domain.includes('parentId: p.replyTo || p.parentId')],
  ['post reactions open the originating post', domain.includes('case "LIKE_ADDED"') && domain.includes('postId: p.postId')],
  ['story reactions create user-facing alerts', domain.includes('case "STORY_REACTION"')],
  ['listing create, update and share events notify marketplace users', domain.includes('case "MARKETPLACE_LISTING_CREATED"') && domain.includes('case "MARKETPLACE_LISTING_UPDATED"') && domain.includes('case "MARKETPLACE_LISTING_SHARED"')],
  ['orders and reviews open their marketplace destinations', domain.includes('case "MARKETPLACE_ORDER_CREATED"') && domain.includes('case "MARKETPLACE_REVIEW"') && domain.includes('orderId: p.orderId || p.id')],
  ['payment and purchase lifecycle events route to wallet or marketplace', domain.includes('case "PAYMENT_INITIATED"') && domain.includes('case "PAYMENT_COMPLETED"') && domain.includes('case "PAYMENT_FAILED"') && domain.includes('case "PAYMENT_REFUNDED"')],
  ['marketplace and wallet event groups subscribe to notification events', catalog.includes('"MARKETPLACE_REVIEW"') && catalog.includes('"MARKETPLACE_LISTING_SHARED"') && catalog.includes('"PAYMENT_COMPLETED"') && catalog.includes('"PAYMENT_FAILED"')],
  ['deep-link resolver supports group, post, listing, order and payment targets', targets.includes('explicitOpen === "communities"') && targets.includes('base.listingId || base.orderId') && targets.includes('base.paymentIntentId')],
  ['notification bell preserves existing pending action handling', bell.includes('pendingAction') && bell.includes('pending-connection:') && bell.includes('pending-match:')],
  ['pending group invitations are fetched from the authenticated invite inbox', bell.includes('fetch("/api/messaging/group-invites"') && bell.includes('pending-group-invite:')],
  ['pending marketplace order actions are projected from durable authenticated orders', bell.includes('fetch("/api/marketplace/orders"') && bell.includes('pending-market-order:') && bell.includes('sellerNeedsAttention') && bell.includes('buyerNeedsPayment')],
  ['pending group and marketplace actions remain visible and unread until source resolution', bell.includes('...pendingGroupInviteRows, ...pendingMarketplaceOrderRows') && bell.includes('pendingAction: true')],
  ['pending action projections are included in the notification bell unread count', bell.includes('const pendingActionUnread = Array.from(durableById.values())') && bell.includes('exactUnifiedUnread + announcementUnread + pendingActionUnread')],
  ['device dismissal cannot suppress the count for unresolved pending actions', bell.includes('if (!deleted || pendingAction) durableById.set(item.id, item)')],
  ['group chat messages are separated from community invite reminders in the attention summary', center.includes('activeGroupChatMessage') && attention.includes('openTarget(n) === \"messages\" && !Boolean((n.data as { pendingAction?: boolean } | undefined)?.pendingAction)')],
  ['runtime deep-link regression covers group chat, community invitations and payment targets', deepLinkTests.includes('group chat notification opens the exact group conversation') && deepLinkTests.includes('community invitation opens the community request destination') && deepLinkTests.includes('payment lifecycle notification opens its wallet transaction')],
  ['notification bucket runtime regression is wired into prebuild and static verification', bucketTests.includes('group chat messages appear in Messages') && ['prebuild:checks', 'verify:static'].every((key) => pkg.scripts?.[key]?.includes('test-run754-notification-buckets.mjs'))],
  ['RUN754 coverage is mandatory in prebuild and static verification', ['prebuild:checks', 'verify:static'].every((key) => pkg.scripts?.[key]?.includes('check-run754-cross-service-notification-coverage.mjs'))],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`RUN754 cross-service notification checks: ${checks.length - failed}/${checks.length} passed`)
process.exit(failed ? 1 : 0)
