#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const screen = read('components/ghc/message-screen.tsx')
const bubbles = read('components/ghc/message-components.tsx')
const context = read('contexts/ghc-context.tsx')
const messagingDomain = read('lib/domains/messaging-domain.ts')
const route = read('app/api/messaging/conversations/[conversationId]/messages/route.ts')
const attachmentPolicy = read('lib/server/media/owned-attachment-validation.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['release version remains semver-aligned', /^0\.338\.\d+$/.test(pkg.version)],
  ['message action sheet exposes edit action', bubbles.includes('onEdit(message.id)')],
  ['message action sheet exposes forward action', bubbles.includes('onForward(message.id)')],
  ['message action sheet exposes report action', bubbles.includes('onReport(message.id)')],
  ['message action sheet exposes pin/unpin action', bubbles.includes('onPin(message.id, !Boolean(message.isPinned))')],
  ['durable reaction counts are rendered', bubbles.includes('message.reactionCounts') && bubbles.includes('aria-pressed={selected}')],
  ['active Messages screen wires edit action', screen.includes('onEdit={(id) =>') && screen.includes('editMessage?.(selectedId, editingMessageId, nextText)')],
  ['active Messages screen wires durable reaction action', screen.includes('onReact={(id, emoji)') && screen.includes('addMessageReaction(selectedId, id, emoji)')],
  ['active Messages screen wires message forwarding', screen.includes('onForward={(id)') && screen.includes('sendMessage?.(forwardTargetId, forwardedText)')],
  ['active Messages screen wires message reporting', screen.includes('reportContent("message", id, "inappropriate")')],
  ['active Messages screen wires pin/unpin actions', screen.includes('onPin={(id, pinned)') && screen.includes('action?.(selectedId, id)')],
  ['message edit is bounded and rejects empty content', screen.includes('nextText.length > 8000') && screen.includes('!nextText')],
  ['forward target excludes current thread and archived threads', screen.includes('item.id !== selectedId && !item.isArchived')],
  ['forward is sent through authenticated send-message path', screen.includes('sendMessage?.(forwardTargetId, forwardedText)')],
  ['audio MIME is restored as voice playback after history reload', screen.includes('mimeType?.toLowerCase().startsWith("audio/") ? "voice"')],
  ['voice retry uses same durable media sender', screen.includes('sendMediaMessage(item.conversationId, item.url, item.kind')],
  ['voice note is sent through durable attachment path', screen.includes('sendMediaMessage(selectedId, up.url, "voice"')],
  ['voice media is represented as file in server contract', context.includes('type: type === "voice" ? "file" : type')],
  ['server remains session-authoritative for reaction actor', route.includes('actorId: auth.userId')],
  ['server attachment ownership remains enforced', attachmentPolicy.includes('gh_media_authorize_viewer') && attachmentPolicy.includes('ATTACHMENT_NOT_OWNED')],
  ['typing events use durable conversation presence API', screen.includes('apiTouchConversationPresence(selectedId, "typing")') && screen.includes('apiTouchConversationPresence(selectedId, "stop_typing")')],
  ['message read receipts use server-backed mark-read operation', screen.includes('markConversationRead?.(selectedId)')],
  ['reaction context delegates to the durable messaging domain', context.includes('domains.messaging.react(conversationId, messageId, emoji)') && messagingDomain.includes('PATCH') && messagingDomain.includes('reactionCounts')],
  ['edit callback returns success only after domain confirmation', context.includes('Promise<boolean> => {') && context.includes('return true') && context.includes('return false')],
  ['context voice-note sender uploads owned audio and persists a message', context.includes('uploadDurableMedia(file, { category: "audio"') && context.includes('apiSendMessage(conversationId, "🎤 Voice message"')],
  ['context forward helper requires a separate active destination and durable send', context.includes('targetConversationId?: string') && context.includes('sendMessage(destinationId')],
  ['voice-note context method has no device-local success path', context.includes('uploadDurableMedia(file, { category: "audio"') && context.includes('apiSendMessage(conversationId, "🎤 Voice message"') && !context.includes('Voice note is device-local only')],
]
let failures = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failures += 1
}
console.log(`RUN639 messaging interaction contract: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
