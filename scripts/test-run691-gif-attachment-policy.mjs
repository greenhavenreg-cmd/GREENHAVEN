#!/usr/bin/env node
import assert from "node:assert/strict"
import { reconcileAttachmentWithAsset } from "../lib/server/media/message-attachment-policy.ts"

const result = reconcileAttachmentWithAsset(
  { id: "gif-attachment", type: "image", url: "https://media.example.invalid/gif", fileName: "reaction.gif" },
  { mime_type: "image/gif", byte_size: 1024, media_kind: "gif", owner_id: "pioneer-1", status: "ready", deleted_at: null },
  "pioneer-1",
)
assert.equal(result.ok, true)
if (result.ok) {
  assert.equal(result.attachment.type, "gif")
  assert.equal(result.attachment.mimeType, "image/gif")
  assert.equal(result.attachment.sizeBytes, 1024)
}
assert.deepEqual(
  reconcileAttachmentWithAsset(
    { id: "gif-attachment", type: "image", url: "https://media.example.invalid/gif" },
    { mime_type: "image/gif", byte_size: 1024, media_kind: "gif", owner_id: "pioneer-2", status: "ready", deleted_at: null },
    "pioneer-1",
  ),
  { ok: false, error: "ATTACHMENT_NOT_OWNED" },
)
console.log("PASS server-authoritative GIF classification and ownership rejection")
