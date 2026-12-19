import assert from 'node:assert/strict'
import { bucketForNotification } from '../lib/notification-center.ts'
import { buildAttentionSignals } from '../lib/unified-attention.ts'

const make = (type, data, title = 'Update') => ({ id: `${type}-1`, type, title, message: title, icon: '🔔', timestamp: 1, read: false, data })
const groupChat = make('group', { category: 'communities', open: 'messages', conversationId: 'conversation-1', groupId: 'group-1' }, 'New group message')
const groupInvite = make('group', { category: 'communities', open: 'messages', conversationId: 'conversation-2', groupId: 'conversation-2', pendingAction: true }, 'Group invitation waiting for you')
const marketOrder = make('marketplace_order', { category: 'marketplace', open: 'marketplace', orderId: 'order-1', pendingAction: true }, 'Marketplace order needs attention')
const payment = make('payment', { category: 'wallet', open: 'wallet', transactionId: 'transaction-1' }, 'Payment confirmed')
const postComment = make('post_comment', { category: 'comments', open: 'feed', postId: 'post-1', commentId: 'comment-1' }, 'New comment')

assert.equal(bucketForNotification(groupChat), 'messages')
console.log('PASS group chat messages appear in Messages')
assert.equal(bucketForNotification(groupInvite), 'community')
console.log('PASS pending group invitations appear in Community')
assert.equal(bucketForNotification(marketOrder), 'marketplace')
console.log('PASS pending marketplace orders appear in Marketplace')
assert.equal(bucketForNotification(payment), 'ghc')
console.log('PASS payment activity appears in Wallet/GHC')
assert.equal(bucketForNotification(postComment), 'social')
console.log('PASS post engagement appears in Social')
const signals = buildAttentionSignals([groupChat, groupInvite, marketOrder, payment])
assert.equal(signals.find((x) => x.kind === 'messages')?.count, 1)
assert.equal(signals.find((x) => x.kind === 'community')?.count, 1)
assert.equal(signals.find((x) => x.kind === 'marketplace')?.count, 1)
assert.equal(signals.find((x) => x.kind === 'wallet')?.count, 1)
console.log('PASS attention summary separates group chat, group invites, marketplace and wallet work')
console.log('RUN754 notification bucket runtime checks: 6/6 passed')
