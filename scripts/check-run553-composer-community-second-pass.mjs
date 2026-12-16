import fs from 'node:fs'

const composer = fs.readFileSync('components/ghc/unified-compose.tsx', 'utf8')
const context = fs.readFileSync('contexts/ghc-context.tsx', 'utf8')
const poll = fs.readFileSync('components/ghc/poll-composer.tsx', 'utf8')
const challenge = fs.readFileSync('components/ghc/challenge-composer.tsx', 'utf8')
const run271 = fs.readFileSync('scripts/check-run271-social-publishing-integrity.mjs', 'utf8')
const worklog = fs.readFileSync('docs/UPGRADE-WORKLOG-0.338.206.md', 'utf8')
const checks = []
const check = (name, ok) => checks.push([name, Boolean(ok)])

// Main composer lifecycle — ten controls.
check('canonical post creation fails closed when the connection is offline', /Feed publishing is online-only until a durable server-backed outbox exists[\s\S]*?if \(!state\.isOnline \|\| \(typeof navigator !== "undefined" && navigator\.onLine === false\)\)/.test(context))
check('canonical post creation no longer places posts in a local-only offline queue', !/type: "create_post"[\s\S]*?maxRetries: 3/.test(context))
check('main composer clears cancelled upload progress when it closes', /activeUploadControllerRef\.current\?\.abort\(\)[\s\S]*?setUploadProgress\(null\)/.test(composer))
check('external close requests are ignored while upload or publish is active', /closeRef\.current = \(\) => \{\s*if \(uploadProgress \|\| isPublishing\) return/.test(composer))
check('successful post/story close releases the publish lock despite the generation fence', /composeGenerationRef\.current \+= 1[\s\S]*?publishingRef\.current = false[\s\S]*?setIsPublishing\(false\)/.test(composer))
check('post text is locked once publishing begins', /<textarea[\s\S]*?value=\{text\}[\s\S]*?disabled=\{isPublishing\}/.test(composer))
check('audience trigger exposes expanded and controlled-region semantics', composer.includes('aria-expanded={showAudience}') && composer.includes('aria-controls="compose-audience-options"'))
check('audience choices expose selected state and are locked while publishing', /disabled=\{isPublishing\}\s+aria-pressed=\{audience === opt\.id\}/.test(composer))
check('Community target is locked during publish', /<select[\s\S]*?value=\{selectedCommunityId\}[\s\S]*?disabled=\{isPublishing\}/.test(composer))
check('poll launch cannot interrupt an upload or active post publish', /ghc:open-poll[\s\S]*?disabled=\{isPublishing \|\| Boolean\(uploadProgress\)\}/.test(composer))
check('challenge launch cannot interrupt an upload or active post publish', /ghc:open-challenge[\s\S]*?disabled=\{isPublishing \|\| Boolean\(uploadProgress\)\}/.test(composer))
check('manual draft save verifies the draft is actually readable after write', /const saved = upsertPostDraft\([\s\S]*?if \(!getPostDraft\(saved\.id\)\)/.test(composer))
check('autosave timestamp advances only after persisted draft can be read back', /if \(!getPostDraft\(saved\.id\)\) return[\s\S]*?setLastSavedAt\(saved\.lastEditedAt\)/.test(composer))

// Media admission and recovery — ten controls.
const videoStart = composer.slice(composer.indexOf('const handleVideo = async'), composer.indexOf('const hashSuggestions'))
check('video MIME/type validation runs before allocating the upload controller', videoStart.indexOf('validateMediaFile(file, "video")') < videoStart.indexOf('const controller = beginUpload()'))
check('video size validation runs before allocating the upload controller', videoStart.indexOf('file.size > 40 * 1024 * 1024') < videoStart.indexOf('const controller = beginUpload()'))
check('video metadata inspection runs before allocating the upload controller', videoStart.indexOf('await validatePulseVideo(file)') < videoStart.indexOf('const controller = beginUpload()'))
check('video generation and identity are rechecked after metadata inspection', /await validatePulseVideo\(file\)[\s\S]*?generation !== composeGenerationRef\.current \|\| IdentityService\.getCurrentUserId\(\) !== expectedUserId/.test(videoStart))
check('video mode is explicitly limited to supported post/story modes', /if \(!file \|\| \(mode !== "post" && mode !== "story"\)\) return/.test(videoStart))
check('failed attachment remains in recovery list until success clears it', /const retryFailedAttachment = \([\s\S]*?Keep the recovery entry until the upload handler confirms durable success/.test(composer) && !/const retryFailedAttachment = \([\s\S]*?setFailedAttachments\(\(previous\) => previous\.filter\(\(item\) => item\.id !== attachment\.id\)\)/.test(composer))
check('photo retry success clears only the matching failed attachment', /clearFailedAttachment\(file\)[\s\S]*?images\.push\(up\.url\)/.test(composer))
check('video retry success clears only the matching failed attachment', /if \(up\.ok && up\.url && isDurableMediaUrl\(up\.url\)\) \{\s*clearFailedAttachment\(file\)/.test(videoStart))
check('document retry success clears only the matching failed attachment', /if \(up\.ok && up\.url && isDurableMediaUrl\(up\.url\)\) \{\s*clearFailedAttachment\(file\)/.test(composer.slice(composer.indexOf('const handleDoc'), composer.indexOf('const handleVideo'))))
check('publish rejects every non-durable media class before server submission', composer.includes('selectedImages.filter((u) => !isDurableMediaUrl(u))') && composer.includes('!isDurableMediaUrl(selectedVideo)') && composer.includes('!isDurableMediaUrl(selectedDoc)'))

// Community board targeting — ten controls.
check('Community board choices require confirmed domain membership', composer.includes('isCommunityMemberDomain(community, composeViewerId)'))
check('Community board targeting is explicitly independent of Chat membership', composer.includes('Community Chat participation is deliberately not used as the membership authority'))
check('Community options are deduplicated by canonical ID', composer.includes('const byId = new Map<string, { id: string; name: string }>()') && composer.includes('byId.has(id)'))
check('Community IDs are trimmed and bounded before rendering', /String\(community\.communityId \|\| conversation\.id \|\| ""\)\.trim\(\)[\s\S]*?id\.length > 180/.test(composer))
check('Community labels are trimmed and bounded before rendering', /String\(conversation\.groupName \|\| conversation\.participantName \|\| "Community"\)\.trim\(\)\.slice\(0, 100\)/.test(composer))
check('Community membership identity is resolved from the active authenticated identity', composer.includes('const composeViewerId = IdentityService.getCurrentUserId() || "current-user"'))
check('stale saved Community target remains visible as unavailable instead of falling back silently', composer.includes('Unavailable community — membership needs refreshing'))
check('stale Community target presents an explicit user remediation message', composer.includes('Your membership is no longer confirmed for this community. Choose Personal feed or another community before publishing.'))
check('stale Community target blocks publish readiness', /selectedCommunityIsAvailable = !selectedCommunityId \|\| communityOptions\.some/.test(composer) && /\) && selectedCommunityIsAvailable/.test(composer))
check('Community target is revalidated immediately before publish', /selectedCommunityId && !communityOptions\.some\(\(community\) => community\.id === selectedCommunityId\)/.test(composer))

// Poll creation — ten controls.
check('poll API success must explicitly confirm durable storage', /durable = data\.durable === true[\s\S]*?if \(!durable\)/.test(poll))
check('poll feed announcement is not attempted before durable poll confirmation', poll.indexOf('if (!durable)') < poll.indexOf('const ok = await createPost'))
check('poll feed failure discloses that the poll already exists', poll.includes('The poll was created, but its feed announcement could not be published'))
check('poll options are deduplicated case-insensitively after trimming', poll.includes('duplicateOptions') && poll.includes('toLocaleLowerCase()'))
check('poll submit is protected by a synchronous single-flight ref', poll.includes('busyRef.current') && poll.includes('busyRef.current = true'))
check('poll publishing is blocked when either UI or browser reports offline', poll.includes('isOffline || (typeof navigator !== "undefined" && navigator.onLine === false)'))
check('poll question and option fields have native limits', poll.includes('maxLength={280}') && poll.includes('maxLength={80}'))
check('poll choices remain bounded to two through six options', poll.includes('options.length >= 6') && poll.includes('options.length <= 2'))
check('poll duration and audience selections expose pressed state', poll.includes('aria-pressed={duration === d.id}') && poll.includes('aria-pressed={audience === a}'))
check('poll local cache is written only after feed distribution succeeds', poll.indexOf('const ok = await createPost') < poll.indexOf('localStorage.setItem(key,'))

// Challenge creation — ten controls.
check('challenge server record is created before the feed announcement', challenge.indexOf('fetch("/api/social/challenges"') < challenge.indexOf('const ok = await createPost'))
check('challenge is cancelled server-side when feed distribution fails', /else \{[\s\S]*?action: "cancel", challengeId/.test(challenge))
check('challenge creation is blocked while offline', challenge.includes('navigator.onLine === false') && challenge.includes('disabled={busy || isOffline || mediaBusy}'))
check('challenge submit is protected by a synchronous single-flight ref', challenge.includes('busyRef.current') && challenge.includes('busyRef.current = true'))
check('custom challenge title has a minimum-length validation', challenge.includes('customTitle.trim().length < 4'))
check('custom challenge fields have native limits and state guards', challenge.includes('maxLength={80}') && challenge.includes('slice(0, 80)') && challenge.includes('maxLength={240}') && challenge.includes('slice(0, 240)'))
check('challenge invite setting controls server visibility and feed audience', challenge.includes('visibility: inviteNetwork ? "public" : "private"') && challenge.includes('inviteNetwork ? "public" : "private"'))
check('challenge copy preserves server-authoritative reward validation', challenge.includes('Rewards, if any, require separate server validation.'))
check('challenge failures are caught and surfaced without local success claims', challenge.includes('catch (error)') && challenge.includes('Could not create challenge'))
check('challenge template choices expose accessible selected state', challenge.includes('aria-pressed={templateId === t.id}'))

// Release integration — two historical-contract repairs.
check('legacy RUN271 composer assertion now checks the confirmed-member Community picker', run271.includes('isCommunityMemberDomain\\(community, composeViewerId\\)'))
check('current release worklog carries ten implementation steps and explicit runtime/source-only limits', (worklog.match(/^\d+\. /gm) || []).length >= 10 && worklog.includes('source-only verification scope') && worklog.includes('Node.js 24.15.0'))

let failures = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failures++
}
console.log(`RUN553 composer and Community second pass: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
