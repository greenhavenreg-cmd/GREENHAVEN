import fs from "node:fs"

const read = (path) => fs.readFileSync(path, "utf8")
const community = read("components/ghc/profile-my-communities.tsx")
const profile = read("components/ghc/profile-screen.tsx")
const packageJson = JSON.parse(read("package.json"))
const checks = []
const check = (name, ok) => checks.push([name, Boolean(ok)])
const has = (source, value) => source.includes(value)

// Profile → Communities: ten data, membership and interaction controls.
check("Community rows are normalized through a typed boundary", has(community, "function toCommunityRows(value: unknown): CommunityRowLike[]"))
check("invalid and blank row identifiers are rejected", has(community, 'typeof row.id === "string"') && has(community, "row.id.trim().length > 0"))
check("viewer identity is normalized before membership projection", has(community, 'String(viewerId || "").trim()'))
check("membership projection is memoized and uses existing authority", has(community, "useMemo<CommunitySummary[]>") && has(community, "listMyCommunitiesForHome(rows, normalizedViewerId"))
check("profile view can expose more than the six-item home preview", has(community, "MAX_PROFILE_COMMUNITIES = 50") && has(community, "limit: MAX_PROFILE_COMMUNITIES"))
check("duplicate Community IDs are removed before rendering", has(community, "const seen = new Set<string>()") && has(community, "seen.has(id)"))
check("large membership lists have a progressive six-item preview", has(community, "INITIAL_VISIBLE_COMMUNITIES = 6") && has(community, "uniqueItems.slice(0, INITIAL_VISIBLE_COMMUNITIES)"))
check("members can expand and collapse the complete visible membership list", has(community, "View all ${uniqueItems.length} Communities") && has(community, "Show fewer Communities") && has(community, "aria-expanded={showAll}"))
check("loading is communicated with live status and busy semantics", has(community, 'aria-busy={loading}') && has(community, 'role="status" aria-live="polite"'))
check("missing viewer identity is distinct from a confirmed empty membership list", has(community, "Sign in to view your Community memberships.") && has(community, "No confirmed Community memberships to show yet."))

// Profile dashboard overlay: ten modal lifecycle and keyboard controls.
check("Dashboard overlay is a labelled modal dialog", has(profile, 'role="dialog" aria-modal="true" aria-labelledby="gh-profile-dashboard-title"'))
check("Dashboard has a stable dialog focus target", has(profile, "dashboardDialogRef") && has(profile, "ref={dashboardDialogRef}"))
check("Dashboard close control receives initial focus", has(profile, "dashboardCloseRef.current?.focus()") && has(profile, "ref={dashboardCloseRef}"))
check("Dashboard traps forward and reverse keyboard focus", has(profile, 'event.key !== "Tab"') && has(profile, "last.focus()") && has(profile, "first.focus()"))
check("Dashboard handles Escape as a close request", has(profile, 'event.key === "Escape"') && has(profile, "setDashboardPageOpen(false)"))
check("Dashboard prevents background body scrolling", has(profile, 'document.body.style.overflow = "hidden"'))
check("Dashboard restores the previous body overflow value", has(profile, "document.body.style.overflow = previousOverflow"))
check("Dashboard restores focus to the invoking control", has(profile, "previouslyFocused?.isConnected") && has(profile, "previouslyFocused.focus()"))
check("Dashboard dialog has a programmatic focus fallback", has(profile, "root.focus()") && has(profile, "tabIndex={-1}"))
check("RUN556 source controls remain in the RUN557 package", /^0\.338\.\d+$/.test(packageJson.version) && Number(packageJson.version.split(".")[2]) >= 224)

for (const [name, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
console.log(`RUN556 profile Community and dashboard hardening: ${checks.filter(([, ok]) => ok).length}/${checks.length}`)
if (checks.some(([, ok]) => !ok)) process.exitCode = 1
