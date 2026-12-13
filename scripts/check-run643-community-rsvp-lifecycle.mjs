import fs from 'node:fs'
import assert from 'node:assert/strict'

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const ui = read('components/ghc/community-features-ui.tsx')
const hub = read('components/ghc/premium-community-hub.tsx')
const screen = read('components/ghc/communities-screen.tsx')
const context = read('contexts/ghc-context.tsx')
const platform = read('app/api/communities/[id]/platform/route.ts')

const checks = [
  ['event card supports canonical three-state RSVP', /"going" \| "maybe" \| "declined"/.test(ui)],
  ['event card offers Going, Maybe and Not going', ['Going', 'Maybe', 'Not going'].every((x) => ui.includes(`label: "${x}"`))],
  ['legacy boolean RSVP does not falsely offer Maybe', /const rsvpOptions:[\s\S]*?= onSetRsvp[\s\S]*?:[\s\S]*?\[\s*\{ value: "going"[\s\S]*?\{ value: "declined"/.test(ui)],
  ['RSVP controls expose selected state accessibly', /aria-pressed=\{rsvpStatus === option\.value\}/.test(ui)],
  ['RSVP state changes only after callback success', /if \(result === false\) setRsvpError\(true\)\s*else setRsvpStatus\(next\)/.test(ui)],
  ['RSVP controls expose busy and error feedback', ui.includes('Saving your RSVP…') && ui.includes('Your RSVP was not saved')],
  ['community hub exposes canonical RSVP callback', hub.includes('onSetRsvp?: (eventId: string, status: "going" | "maybe" | "declined")')],
  ['community screen wires canonical RSVP callback', screen.includes('onSetRsvp={async (eventId, status)')],
  ['context persists RSVP through server endpoint', context.includes('action: "event_rsvp", eventId, status')],
  ['context retains maybe status in local projection', context.includes('rsvpStatus: status')],
  ['server accepts maybe RSVP status', platform.includes('["going", "maybe", "declined"]')],
  ['event RSVP remains session-authenticated', platform.includes('resolveAuthenticatedUser(request.headers)')],
  ['event RSVP remains rate-limited', platform.includes('enforceUserMutationRateLimit(auth.userId')],
]
for (const [name, ok] of checks) {
  assert.equal(ok, true, name)
  process.stdout.write(`PASS ${name}\n`)
}
process.stdout.write(`RUN643 community RSVP lifecycle: ${checks.length}/${checks.length} passed\n`)
