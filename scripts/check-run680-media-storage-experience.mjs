#!/usr/bin/env node
/** RUN680 whole-project media upload/download and Storage readiness contract. */
import assert from "node:assert/strict"
import { mediaMimeMatchesSignature, sniffMediaMime } from "../lib/server/media/path-policy.mjs"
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
const directComplete = read("app/api/media/direct-upload-complete/route.ts")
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
  ["both environments have the canonical private bucket and safe provisioning is documented", docs.includes("Current live status (2026-12-24)") && docs.includes("zvxymzwahfafeuyxvpzz") && docs.includes("jhlsjnmfpakvibuuoygx") && docs.includes("50 MiB") && docs.includes("audit-supabase-storage.mjs --provision") && docs.includes("Do not make the bucket public")],
  ["direct signed uploads verify object bytes before finalization", directComplete.includes("Range: \"bytes=0-15\"") && directComplete.includes("sniffMediaMime(objectPrefix)") && directComplete.includes("UPLOADED_OBJECT_SIGNATURE_MISMATCH")],
  ["shared MIME signature policy rejects mismatches and accepts supported signatures", sniffMediaMime(Buffer.from([0xff,0xd8,0xff,0xe0,0,16,0x4a,0x46,0x49,0x46,0,1])) === "image/jpeg" && sniffMediaMime(Buffer.from("%PDF-1.7\\n1234")) === "application/pdf" && sniffMediaMime(Buffer.from([0,0,0,24,0x66,0x74,0x79,0x70,0x61,0x76,0x69,0x66,0,0,0,0])) === "image/avif" && sniffMediaMime(Buffer.from([0x1a,0x45,0xdf,0xa3,0,0,0,0,0,0,0,0])) === "video/webm" && mediaMimeMatchesSignature("audio/webm", "video/webm") && !mediaMimeMatchesSignature("image/png", "image/jpeg") && sniffMediaMime(Buffer.alloc(16)) === null],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`\nRUN680 media storage experience: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
