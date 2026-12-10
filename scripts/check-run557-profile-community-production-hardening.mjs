import fs from "node:fs"

const read = (path) => fs.readFileSync(path, "utf8")
const feed = read("components/ghc/enhanced-feed-screen.tsx")
const profile = read("components/ghc/profile-my-communities.tsx")
const hub = read("components/ghc/premium-community-hub.tsx")
const pkg = JSON.parse(read("package.json"))
const checks = []
const check = (label, ok) => checks.push([label, Boolean(ok)])
const has = (source, value) => source.includes(value)

// Feed/profile pagination contract — ten controls.
check("feed pagination consumes the canonical object cursor", has(feed, "page.nextCursor.before") && has(feed, "page.nextCursor.beforeId"))
check("feed cursor timestamp is a safe integer", has(feed, "Number.isSafeInteger(page.nextCursor.before)"))
check("feed cursor timestamp must be positive", has(feed, "page.nextCursor.before > 0"))
check("feed cursor ID must be a string", has(feed, 'typeof page.nextCursor.beforeId === "string"'))
check("feed cursor ID must be non-empty after trim", has(feed, "page.nextCursor.beforeId.trim().length > 0"))
check("the invalid string-cursor narrowing is removed", !has(feed, 'typeof page.nextCursor === "string"'))
check("feed owner identity is fenced across pagination", has(feed, "activeOwner !== ownerAtStart"))
check("feed request generation prevents stale pagination commits", has(feed, "requestGeneration !== loadMoreGenerationRef.current"))
check("fetched posts are revealed even on a final short page", has(feed, "if (fetchedCount > 0) setDisplayedPostsCount"))
check("missing canonical refresh capability fails closed", has(feed, "if (typeof refreshFeed !== \"function\")"))

// Profile → My Communities — ten controls.
check("Community conversation input is bounded before projection", has(profile, "value.slice(0, 1000)"))
check("Community IDs are required and bounded", has(profile, "row.id.trim().length <= 180"))
check("control characters are rejected from Community IDs", has(profile, "!/[\\u0000-\\u001f\\u007f]/.test(row.id)"))
check("viewer identity is normalized and bounded", has(profile, 'String(viewerId || "").trim().slice(0, 180)'))
check("invalid viewer control characters fail closed", has(profile, "/[\\u0000-\\u001f\\u007f]/.test(normalizedViewerId)"))
check("membership uses the canonical adapter", has(profile, "listMyCommunitiesForHome(rows, normalizedViewerId"))
check("membership projection remains memoized", has(profile, "useMemo<CommunitySummary[]>"))
check("duplicate Community IDs are removed", has(profile, "const seen = new Set<string>()") && has(profile, "seen.has(id)"))
check("profile membership list is bounded to 50", has(profile, "MAX_PROFILE_COMMUNITIES = 50"))
check("expanded list is scoped to the active viewer identity", has(profile, "expandedForViewer === normalizedViewerId") && has(profile, "setExpandedForViewer(showAll ? null : normalizedViewerId)"))

// Board and discussion — ten controls.
check("Community Board cursor is structurally validated", has(hub, "function isValidCommunityBoardCursor"))
check("malformed cursors cannot trigger another page", has(hub, "if (!isValidCommunityBoardCursor(cursor) || canonicalBoardLoadingMore) return"))
check("non-advancing cursors stop pagination loops", has(hub, "isStrictlyOlderFeedCursor(nextCursor, cursor)") && has(hub, "setCanonicalBoardNextCursor(cursorAdvanced ? nextCursor : null)"))
check("board posts are deduplicated by stable ID", has(hub, "const byId = new Map(current.map((post) => [String(post.id || \"\"), post]))"))
check("visible board projection is memoized", has(hub, "const visibleBoardPosts = useMemo"))
check("board search input is bounded", has(hub, "boardQuery} maxLength={120}"))
check("board filter state is exposed accessibly", has(hub, "aria-pressed={boardFilter === f}"))
check("board sort state is exposed accessibly", has(hub, "aria-pressed={boardSort === s}"))
check("empty search results are distinct from an empty board", has(hub, "No posts match these filters") && has(hub, "Clear filters"))
check("discussion draft clears only after confirmed publish", has(hub, "const posted = await onPost(body, \"text\")") && has(hub, 'if (!posted) { setDiscussionError(true); return }'))

// Verified member directory — ten controls.
check("directory reads require durable server confirmation", has(hub, "payload.durable !== true"))
check("directory request is abortable", has(hub, "memberDirectoryAbortRef.current?.abort()") && has(hub, "signal: controller.signal"))
check("directory responses are request-generation fenced", has(hub, "requestId !== memberDirectoryRequestRef.current"))
check("directory responses are community fenced", has(hub, "requestedCommunityId !== community.id"))
check("directory IDs are sanitized and bounded", has(hub, "slice(0, 180)"))
check("directory profile images allow HTTPS or safe same-origin paths", has(hub, 'parsedPhoto.protocol === "https:"'))
check("appended directory pages merge by stable member ID", has(hub, "new Map<string, (typeof rows)[number]>"))
check("pagination offset follows raw server rows, not deduplicated UI rows", has(hub, "memberDirectoryServerOffsetRef.current = offset + receivedCount"))
check("empty pages cannot keep a broken hasMore loop alive", has(hub, "payload.hasMore === true && receivedCount > 0"))
check("unavailable directory has retry and is not shown as empty", has(hub, "Retry before treating this as an empty directory") && has(hub, "loadMemberDirectory(false)"))

// Announcements, events and resources — ten controls.
check("announcement publish is single-flight", has(hub, "announceBusy"))
check("announcement publish awaits the callback result", has(hub, "await onCreateAnnouncement({ title: announceTitle.trim()"))
check("announcement failed persistence retains the draft", has(hub, "if (result === false) { setAnnounceError(true); return }"))
check("announcement failure is announced accessibly", has(hub, "Announcement was not confirmed as saved") && has(hub, 'role="alert"'))
check("announcement fields are bounded", has(hub, "maxLength={5000}") && has(hub, "maxLength={120}"))
check("event creation requires a future start and ordered end", has(hub, "endsAt <= startsAt || startsAt <= Date.now()"))
check("event virtual links require HTTPS", has(hub, 'validVirtualLink = new URL(virtualLink).protocol === "https:"'))
check("event errors preserve the composer draft", has(hub, "Your draft is preserved."))
check("resource links require HTTPS", has(hub, 'validUrl = new URL(cleanUrl).protocol === "https:"'))
check("resource failed persistence retains the draft", has(hub, "else setResourceError(true)"))

// Community Chat boundary — ten controls.
check("chat status is explicitly tri-state", has(hub, '"loading" | "ready" | "unavailable"'))
check("chat refresh clears stale positive access before checking", has(hub, "setChatState(null)"))
check("chat requests are generation fenced", has(hub, "requestId !== chatStateRequestRef.current"))
check("chat access has a visible loading state", has(hub, "Checking your Community Chat access"))
check("chat access outage fails closed", has(hub, "No join or open action is available until it can be checked"))
check("chat status can be retried", has(hub, "Retry access check") && has(hub, "loadChatState()}"))
check("chat opening requires membership, policy and explicit chat membership", has(hub, "!!community.isJoined && !!canChat && !!chatState?.enabled && !!chatState?.chatMember"))
check("chat creation is an explicit owner action", has(hub, 'runChatAction("create", "members")'))
check("approval-policy chat access remains a separate explicit action", has(hub, 'runChatAction("join")') && has(hub, 'chatState?.privacy === "approval"'))
check("Members-policy chat is synchronized by the database membership trigger", has(read("supabase/migrations/20261204120000_run616_community_chat_membership_automation.sql"), "gh_community_chat_sync_membership") && has(hub, "active community members automatically get access"))

check("RUN557 package version is correct", /^0\.338\.\d+$/.test(pkg.version) && Number(pkg.version.split(".")[2]) >= 224)
for (const [label, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${label}`)
console.log(`RUN557 profile and Community production hardening: ${checks.filter(([, ok]) => ok).length}/${checks.length}`)
if (checks.some(([, ok]) => !ok)) process.exitCode = 1
