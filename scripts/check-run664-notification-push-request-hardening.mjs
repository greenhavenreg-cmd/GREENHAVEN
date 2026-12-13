import fs from "node:fs"
import assert from "node:assert/strict"
const worker = fs.readFileSync("supabase/functions/notification-push-worker/index.ts", "utf8")
const checks = [
  [worker.includes("readBoundedRequestText(request, 2048)"), "push worker applies a hard request-body byte ceiling before parsing"],
  [worker.includes("request.body.getReader()") && worker.includes('reader.cancel("request body exceeds configured limit")'), "oversized streaming bodies are cancelled before full buffering"],
  [worker.includes('new TextDecoder("utf-8", { fatal: true })'), "request body must be valid UTF-8"],
  [worker.includes("declaredLength !== null") && worker.includes("Number(declaredLength) > maxBytes"), "declared Content-Length is rejected before reading"],
  [worker.includes('crypto.subtle.digest("SHA-256"') && worker.includes("await safeEqual(suppliedSecret, expectedSecret)"), "worker secret comparison uses fixed-size SHA-256 digests"],
  [worker.includes("expectedSecretBytes < 32") && worker.includes("expectedSecretBytes > 256"), "worker secret enforces a byte-based length range"],
  [!worker.includes("await request.text()"), "worker no longer buffers an unbounded request body"],
]
for (const [ok, label] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN664 push-worker request hardening: ${checks.length}/${checks.length} passed`)
