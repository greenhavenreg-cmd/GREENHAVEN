#!/usr/bin/env node
/** RUN751: mobile conversation layout and honest delivery feedback contract. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const header = read('components/ghc/message-components.tsx')
const screen = read('components/ghc/message-screen.tsx')
const css = read('app/globals.css')
const marketplace = read('components/ghc/marketplace-screen.tsx')
const checks = [
  ['conversation header is a semantic, width-constrained responsive header', /<header data-gh-chat-header="responsive-v2"/.test(header) && /min-w-0/.test(header)],
  ['desktop conversation actions are grouped and hidden on narrow screens', /data-gh-chat-primary-actions="true"/.test(header) && /hidden shrink-0 items-center gap-0 sm:flex/.test(header)],
  ['mobile overflow menu exposes conversation details and shared media', /Conversation details/.test(header) && /Shared media/.test(header)],
  ['mobile overflow menu preserves search and call actions', /Search messages/.test(header) && /Voice call/.test(header) && /Video call/.test(header)],
  ['chat identity and presence labels truncate instead of breaking vertically', /data-gh-chat-header="responsive-v2"[\s\S]*?text-overflow: ellipsis/.test(css) && /white-space: nowrap/.test(css)],
  ['narrow-screen header has dedicated spacing and fixed menu target', /@media \(max-width: 639px\)[\s\S]*?data-gh-chat-header="responsive-v2"/.test(css)],
  ['delivery failure no longer incorrectly instructs direct-message users to rejoin Communities', !screen.includes('If this is a community chat, open Communities and rejoin')],
  ['failed sends restore the draft and explain that server confirmation was not received', /Your message was not confirmed by the server/.test(screen)],
  ['marketplace retains responsive listing grid breakpoints', /gh-marketplace-listing-grid grid grid-cols-2 gap-2\.5 min-\[640px\]:grid-cols-3 min-\[960px\]:grid-cols-4/.test(marketplace)],
  ['marketplace keeps server-backed seller, order and buyer-protection surfaces', /SellerFollowButton/.test(marketplace) && /ListingQuestionsPanel/.test(marketplace) && /CheckoutPanel/.test(marketplace)],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN751 messaging and marketplace mobile repair: ${checks.length}/${checks.length} passed`)
