#!/usr/bin/env node
/** RUN752: keep backend diagnostics private and present clear, actionable user messages. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const errors = read('lib/ux/user-facing-errors.ts')
const safe = read('lib/client/safe-api-error.ts')
const toast = read('lib/ux/toast-safe-message.ts')
const messages = read('components/ghc/message-screen.tsx')
const marketplace = read('components/ghc/marketplace-screen.tsx')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['direct-message delivery failures have clear, actionable wording', /MESSAGE_SEND_FAILED:\s*"Your message wasn't sent\. Check your connection and try again\."/.test(errors)],
  ['delivery, conversation and recipient restrictions have distinct user messages', ['MESSAGE_NOT_DELIVERED','CONVERSATION_UNAVAILABLE','RECIPIENT_UNAVAILABLE','MESSAGE_REQUEST_REQUIRED','MESSAGE_REQUEST_PENDING'].every((code) => errors.includes(`${code}:`))],
  ['media upload, unsupported format and file-size failures have user-friendly wording', ['MEDIA_UPLOAD_FAILED','MEDIA_TYPE_UNSUPPORTED','MEDIA_TOO_LARGE'].every((code) => errors.includes(`${code}:`))],
  ['marketplace save and service failures have user-facing mappings', ['MARKETPLACE_UNAVAILABLE','LISTING_SAVE_FAILED','MARKETPLACE_REPORTS_UNAVAILABLE'].every((code) => errors.includes(`${code}:`))],
  ['safe API error mapping mirrors messaging and media codes', ['MESSAGE_SEND_FAILED','MESSAGE_NOT_DELIVERED','CONVERSATION_UNAVAILABLE','MEDIA_UPLOAD_FAILED','MEDIA_TYPE_UNSUPPORTED','MEDIA_TOO_LARGE'].every((code) => safe.includes(`${code}:`))],
  ['toast safety continues to mask infrastructure and secret-bearing errors', /toClientSafeErrorMessage/.test(toast) && /CODE_LIKE/.test(toast)],
  ['message send failure no longer mislabels a delivery problem as forbidden access', /userFacingError\("MESSAGE_SEND_FAILED"\)/.test(messages) && !/userFacingError\("FORBIDDEN", "Message/.test(messages)],
  ['group, profile-share, history and search errors are normalized before display', /userFacingError\(error instanceof Error \? error\.message : "", "We couldn't create the group/.test(messages) && /Earlier messages couldn't be loaded/.test(messages) && /Message search is temporarily unavailable/.test(messages)],
  ['marketplace saved-listing failures pass through the safe-message boundary', /toastSafeMessage\(error, "error", "We couldn't update your saved listings/.test(marketplace)],
  ['marketplace publish failures use safe, non-technical language', /toastSafeMessage\(error, "error", "Marketplace is temporarily unavailable\. Your listing was not published/.test(marketplace)],
  ['RUN752 checks are mandatory in static verification and prebuild gates', ['verify:static','prebuild:checks'].every((key) => pkg.scripts[key]?.includes('check-run752-user-facing-error-contracts.mjs'))],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN752 user-facing error contracts: ${checks.length}/${checks.length} passed`)
