import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(p, 'utf8')
const invite = read('app/api/communities/[id]/invitations/route.ts')
const communityChat = read('app/api/communities/[id]/chat/route.ts')
const messages = read('app/api/messaging/conversations/[conversationId]/messages/route.ts')
const groupMessages = read('app/api/messaging/conversations/group/route.ts')
const transfer = read('app/api/economy/transfers/route.ts')
const reward = read('app/api/economy/rewards/claim/route.ts')
const membership = read('app/api/membership/activate/route.ts')
const paymentComplete = read('app/api/payments/complete/route.ts')
const membershipRenew = read('app/api/operator/operational/membership-renew/route.ts')
const notif = read('lib/server/economy/notifications.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['community invitation notification follows successful durable invitation RPC', /if \(!result\.ok \|\| !data\?\.ok\)/.test(invite) && invite.indexOf('gh_community_invitation_create') < invite.lastIndexOf('emitSocialNotification')],
  ['community invitation recipient is the validated invitee and dedupe uses canonical invite ID', /recipientUserId: inviteeId/.test(invite) && /community-invite:\$\{String\(data\.id\)\}/.test(invite)],
  ['community chat review notice follows successful owner-authorized RPC', communityChat.indexOf('gh_community_chat_review') < communityChat.lastIndexOf('emitSocialNotification') && /action === "review"/.test(communityChat)],
  ['community review notification is informational and idempotently keyed', /community-chat-review:\$\{communityId\}:\$\{reviewedUserId\}/.test(communityChat)],
  ['GH Chat messages use durable append result before member notification', /await appendMessage/.test(messages) && /if \(isMessagingStoreDurable\(\) && !result\.idempotent\)/.test(messages) && /gh_social_notify_message_members/.test(messages)],
  ['group conversation invitations notify only after complete RPC-confirmed fan-out', groupMessages.indexOf('gh_messaging_group_create_from_dm') < groupMessages.lastIndexOf('emitSocialNotification') && /Number\(data\.invited_count\) === invitees\.length/.test(groupMessages) && /messaging-group-invite:\$\{conversationId\}:\$\{recipientUserId\}/.test(groupMessages)],
  ['GHC transfer notifications follow authoritative transfer RPC success', /rpcExecuteTransfer/.test(transfer) && /notifyTransferCompleted/.test(transfer) && transfer.indexOf('if (!result.ok)') < transfer.lastIndexOf('notifyTransferCompleted')],
  ['reward claim notification is keyed by server transaction ID', /rpcClaimPending/.test(reward) && /referenceId: String\(result\.transactionId\)/.test(reward) && /reward-claim:\$\{String\(result\.transactionId\)\}/.test(reward)],
  ['memory reward path also keys notification to committed transaction', /referenceId: String\(result\.tx\.id\)/.test(reward) && /reward-claim:\$\{String\(result\.tx\.id\)\}/.test(reward)],
  ['membership Pi notice follows confirmed entitlement grant', /if \(!grant\.granted \|\| !grant\.entitlement\)/.test(membership) && membership.indexOf('notifyMembershipActivated({ userId: auth.userId, tier, referenceId: intent.id') > membership.indexOf('if (!grant.granted')],
  ['membership GHC notice follows authoritative purchase and entitlement read', /if \(!purchase\.ok\)/.test(membership) && /if \(!loaded\.ok\)/.test(membership) && /notifyMembershipActivated\(\{ userId: auth\.userId, tier, referenceId, source: "ghc" \}\)/.test(membership)],
  ['already-active first-party membership retry can repair missed notice without charging', /alreadyActive: true/.test(membership) && /existingResult\.entitlement\.purchaseRef/.test(membership) && /existingSource === "pi" \|\| existingSource === "ghc"/.test(membership)],
  ['Pi completion uses verified payment intent notification bridge', /notifyVerifiedPaymentIntent/.test(paymentComplete) && /completedIntent\.userId === auth\.userId/.test(paymentComplete)],
  ['operator renewal notification follows verified renewal workflow success', membershipRenew.indexOf('renewMembershipFromVerifiedIntent') < membershipRenew.lastIndexOf('recordGhcNotification') && /if \(result\.ok !== true\)/.test(membershipRenew) && /membership-renewed:\$\{paymentIntentId\}/.test(membershipRenew)],
  ['GHC notification records have stable per-event dedupe support', /const dedupeKey = buildDedupe/.test(notif) && /ghc_record_notification_event/.test(notif)],
  ['new release version is aligned', pkg.version === JSON.parse(read('config/release-parity.json')).productVersion && pkg.scripts['prebuild:checks'].includes('check-run653-service-event-recovery.mjs') && pkg.scripts.pretypecheck.includes('check-run653-service-event-recovery.mjs') && pkg.scripts['verify:static'].includes('check-run653-service-event-recovery.mjs')],
]
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); assert.ok(ok, name) }
console.log(`RUN653 service event checks: ${checks.length}/${checks.length} passed`)
