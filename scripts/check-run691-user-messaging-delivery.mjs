#!/usr/bin/env node
/** RUN691: cross-device message receipt and supported attachment contract. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(path, "utf8")
const screen = read("components/ghc/message-screen.tsx")
const attachmentPolicy = read("lib/server/media/message-attachment-policy.ts")
const uploadRoute = read("app/api/media/route.ts")
const directUploadRoute = read("app/api/media/direct-upload-intent/route.ts")
const messageRoute = read("app/api/messaging/conversations/[conversationId]/messages/route.ts")
const store = read("lib/server/messaging/message-store.ts")
const checks = [
  ["active threads poll durable message history every five seconds", /setInterval\(\(\) => \{ void syncThread\(\) \}, 5_000\)/.test(screen)],
  ["inbox unread and conversation previews reconcile every fifteen seconds", /setInterval\(\(\) => \{ void syncInbox\(\) \}, 15_000\)/.test(screen)],
  ["polling skips hidden documents", /document\.visibilityState === "hidden"/.test(screen)],
  ["polling prevents overlapping thread and inbox requests", /threadInFlight/.test(screen) && /inboxInFlight/.test(screen)],
  ["focus and visibility restoration immediately reconcile messages and inbox", /document\.addEventListener\("visibilitychange", onVisible\)/.test(screen) && /window\.addEventListener\("focus", onVisible\)/.test(screen) && /void syncThread\(\)[\s\S]*void syncInbox\(\)/.test(screen)],
  ["poll timers and listeners are cleaned up", /clearInterval\(threadTimer\)/.test(screen) && /clearInterval\(inboxTimer\)/.test(screen) && /removeEventListener\("visibilitychange", onVisible\)/.test(screen)],
  ["attachment picker offers the server-supported image formats", /image\/jpeg,image\/png,image\/webp,image\/gif,image\/avif/.test(screen)],
  ["attachment picker offers the server-supported video formats", /video\/mp4,video\/webm,video\/quicktime/.test(screen)],
  ["attachment picker offers audio files as well as recorded voice notes", /audio\/mpeg,audio\/mp4,audio\/aac,audio\/ogg,audio\/wav,audio\/webm,audio\/flac/.test(screen)],
  ["audio attachments render with inline playback and download", read("components/ghc/message-components.tsx").includes('media.type === "file" && media.mimeType?.startsWith("audio/")') && read("components/ghc/message-components.tsx").includes('<audio className="h-9 min-w-0 flex-1" controls preload="none"')],
  ["attachment picker offers PDF, not unsupported DOC, DOCX, TXT or ZIP formats", /application\/pdf/.test(screen) && !/input\.accept = [^\n]*\.(doc|docx|txt|zip)/.test(screen)],
  ["server MIME allowlist accepts the same audio and image/video/PDF formats", /ALLOWED_AUDIO = new Set\(\["audio\/mpeg", "audio\/mp4", "audio\/aac", "audio\/ogg", "audio\/wav", "audio\/webm", "audio\/flac"\]\)/.test(uploadRoute) && /ALLOWED_FILE = new Set\(\["application\/pdf"\]\)/.test(uploadRoute)],
  ["direct signed-upload route accepts audio and PDF attachments", /ALLOWED_AUDIO = new Set\(\["audio\/mpeg", "audio\/mp4", "audio\/aac", "audio\/ogg", "audio\/wav", "audio\/webm", "audio\/flac"\]\)/.test(directUploadRoute) && /ALLOWED_FILE = new Set\(\["application\/pdf"\]\)/.test(directUploadRoute)],
  ["server reconciles attachment type and MIME from owned durable media records", /reconcileAttachmentWithAsset/.test(attachmentPolicy) && /validateOwnedMediaAttachments/.test(messageRoute)],
  ["message attachment policy classifies supported audio formats", /"audio\/mpeg": "file"/.test(attachmentPolicy) && /"audio\/flac": "file"/.test(attachmentPolicy)],
  ["message persistence rejects blob and data URLs", /isHttpOrStorageUrl/.test(store) && /parsed\.protocol === "https:"/.test(store)],
  ["message writes remain session-derived and rate-limited", /resolveAuthenticatedUser\(request\.headers\)/.test(messageRoute) && /msg-send:\$\{auth\.userId\}/.test(messageRoute)],
]
for (const [label, pass] of checks) {
  assert.ok(pass, label)
  console.log(`PASS ${label}`)
}
console.log(`RUN691 messaging delivery contracts: ${checks.length}/${checks.length} passed`)
