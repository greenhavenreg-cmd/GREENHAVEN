import fs from 'node:fs'

const source = fs.readFileSync('components/ghc/unified-compose.tsx', 'utf8')
const poll = fs.readFileSync('components/ghc/poll-composer.tsx', 'utf8')
const challenge = fs.readFileSync('components/ghc/challenge-composer.tsx', 'utf8')
const checks = [
  ['offline state is initialized from the browser connection before first interaction', /useState\(\(\) => typeof navigator !== "undefined" && navigator\.onLine === false\)/.test(source)],
  ['offline publishing fails closed with an accurate draft-retention message', /if \(typeof navigator !== "undefined" && navigator\.onLine === false\) \{[\s\S]*?Your draft stays on this device; reconnect before publishing/.test(source)],
  ['composer no longer promises an automatic offline publish queue', !source.includes('we will post when you are back online')],
  ['publish control is disabled while the offline state is active', /disabled=\{!canPublish \|\| isPublishing \|\| Boolean\(uploadProgress\) \|\| isOffline\}/.test(source)],
  ['photo capacity is checked before allocating or replacing an upload controller', /const remaining = mode === "post"[\s\S]*?if \(mode === "post" && remaining === 0\)[\s\S]*?const controller = beginUpload\(\)/.test(source)],
  ['over-capacity photo selections are explicitly reported', /files\.length > remaining[\s\S]*?extra files were not added/.test(source)],
  ['photo processing is bounded by the precomputed remaining capacity', /Array\.from\(files\)\.slice\(0, remaining\)/.test(source)],
  ['post text has a native maxLength matching the shared mode limit', /maxLength=\{textMaxForMode\(mode\)\}/.test(source)],
  ['post text still applies the shared limit in its state update', /setText\(e\.target\.value\.slice\(0, textMaxForMode\(mode\)\)\)/.test(source)],
  ['durable media validation remains a publish-time invariant', source.includes('selectedImages.filter((u) => !isDurableMediaUrl(u))') && source.includes('!isDurableMediaUrl(selectedVideo)') && source.includes('!isDurableMediaUrl(selectedDoc)')],
  ['account changes abort in-flight media work and clear private composer state', source.includes('activeUploadControllerRef.current?.abort()') && source.includes('setText("")') && source.includes('setSelectedCommunityId("")')],
  ['publish remains single-flight and idempotency-signature based', source.includes('publishingRef.current || isPublishing || !canPublish') && source.includes('postRequestRef.current.signature !== requestSignature') && source.includes('postRequestRef.current?.id')],
  ['community target is revalidated immediately before publish', /selectedCommunityId && !communityOptions\.some\(\(community\) => community\.id === selectedCommunityId\)/.test(source)],
  ['composer retains its single shared dialog accessibility lifecycle', source.includes('useDialogA11y<HTMLDivElement>') && !source.includes('a11y.createFocusTrap(')],
  ['poll options reject case-insensitive duplicates before publishing', poll.includes('duplicateOptions') && poll.includes('toLocaleLowerCase()') && poll.includes('Each poll option must be unique.')],
  ['poll submission is protected by a synchronous single-flight ref', poll.includes('busyRef.current') && poll.includes('busyRef.current = true') && poll.includes('busyRef.current = false')],
  ['poll question and option lengths have native browser limits', poll.includes('maxLength={280}') && poll.includes('maxLength={80}')],
  ['poll duration and audience controls expose selected state', poll.includes('aria-pressed={duration === d.id}') && poll.includes('aria-pressed={audience === a}')],
  ['poll close and publish controls respect the in-flight state', /onOpenChange\(false\)[\s\S]*?disabled=\{busy\}/.test(poll) && poll.includes('aria-busy={busy}')],
  ['poll modal tracks online/offline changes and disables editing while busy', poll.includes('window.addEventListener("offline", sync)') && poll.includes('window.addEventListener("online", sync)') && poll.includes('disabled={busy}') && poll.includes('!isOffline')],
  ['poll network failures are caught and duplicate-retry risk is disclosed', poll.includes('Poll publishing was interrupted') && poll.includes('Check your polls before retrying')],
  ['poll feed-distribution failure no longer refers to a nonexistent draft', !poll.includes('posting again from drafts') && poll.includes('feed announcement could not be published')],
  ['challenge submission is protected by a synchronous single-flight ref', challenge.includes('busyRef.current') && challenge.includes('busyRef.current = true') && challenge.includes('busyRef.current = false')],
  ['challenge launch is disabled while offline and announces busy state', challenge.includes('isOffline') && challenge.includes('aria-busy={busy || mediaBusy}') && challenge.includes('disabled={busy || isOffline || mediaBusy}')],
  ['challenge modal tracks online/offline changes and locks fields while busy', challenge.includes('window.addEventListener("offline", sync)') && challenge.includes('window.addEventListener("online", sync)') && challenge.includes('disabled={busy}')],
  ['challenge template choices expose selected state accessibly', challenge.includes('aria-pressed={templateId === t.id}')],
  ['custom challenge fields have native browser length limits', challenge.includes('maxLength={80}') && challenge.includes('maxLength={240}')],
]
let failures = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failures++
}
console.log(`RUN552 composer production readiness: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
