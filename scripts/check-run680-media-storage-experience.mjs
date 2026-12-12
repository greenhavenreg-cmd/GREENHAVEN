#!/usr/bin/env node
/** RUN680 whole-project media upload/download and Storage readiness contract. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (path) => readFileSync(path, "utf8")
const upload = read("lib/media/upload-client.ts")
const pipeline = read("lib/media-pipeline.ts")
const download = read("lib/media/download-media.ts")
const messages = read("components/ghc/message-components.tsx")
const groups = read("components/ghc/enhanced-group-message.tsx")
const comments = read("components/ghc/comment-sheet.tsx")
const feedComments = read("components/ghc/feed-enhancements.tsx")
const styles = read("app/globals.css")
const docs = read("docs/SUPABASE-STORAGE-OPERATIONS.md")
const checks = [
  ["large uploads use XMLHttpRequest byte progress without sending cookies to Storage", upload.includes("xhr.upload.onprogress") && upload.includes("xhr.withCredentials = false") && upload.includes("Uploading… ${percent}%")],
  ["signed uploads retain abort handling and account-switch fences", upload.includes('signal?.addEventListener("abort"') && upload.includes("AUTH_CONTEXT_CHANGED") && upload.includes("UPLOAD_CANCELLED")],
  ["legacy media pipeline delegates to the canonical durable uploader", pipeline.includes("uploadDurableMedia(blob") && !pipeline.includes("MEDIA_DIRECT_UPLOAD_REQUIRED: Large uploads")],
  ["download helper supports image, video, audio and file MIME extensions", download.includes('"audio/mpeg": "mp3"') && download.includes('"application/pdf": "pdf"') && download.includes('"audio" | "file"')],
  ["download path resolves private facade and reuses one fetched blob for share/save", download.includes("resolveDisplayMediaUrl(raw)") && download.includes("Fetch once and reuse the same authorized response") && download.includes("Never copy a short-lived signed Storage URL") ],
  ["message file and voice attachments expose explicit download and playback controls", messages.includes('kind: "file"') && messages.includes('kind: "audio"') && messages.includes('aria-label="Play voice message"')],
  ["group voice attachments have native playback and file/audio download actions", groups.includes('aria-label="Play voice note"') && groups.includes('kind: "audio"') && groups.includes('kind: "file"')],
  ["comment file and voice attachments use authorized download helper instead of raw links", comments.includes('kind === "voice" ? "audio" : "file"') && !comments.includes('href={m.url}')],
  ["feed comment media exposes explicit download actions across attachment types", feedComments.includes("downloadMedia(media.url") && feedComments.includes("media.type === \"video\"")],
  ["media attachment cards provide colour, interaction feedback and reduced-motion support", styles.includes(".gh-media-attachment-card") && styles.includes("prefers-reduced-motion: reduce") && styles.includes("gh-media-pulse")],
  ["Mainnet missing-bucket state and safe operator provisioning are documented", docs.includes("zvxymzwahfafeuyxvpzz") && docs.includes("audit-supabase-storage.mjs --provision") && docs.includes("Do not make the bucket public")],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`\nRUN680 media storage experience: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
