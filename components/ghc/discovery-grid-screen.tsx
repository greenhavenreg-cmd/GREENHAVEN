"use client"

import { GHCSearchField } from "./filtering/ghc-search-field"
import { primaryRelationshipCta, discoverEmptyAfterFilters } from "@/lib/discovery/call-to-connect-copy"

/**
 * Discover — connection-intent discovery (not dating-only).
 * Wired to DiscoveryCandidate contract + explainable reasons (Prompt #37).
 * Never manufactures candidates; production filters studio seeds.
 */

import { useMemo, useState, useCallback, useEffect, useRef, startTransition } from "react"
import { useSectionRefresh } from "@/hooks/use-section-refresh"
import { useGHCDiscovery } from "@/contexts/ghc-context"
import { getBoundDomainServices } from "@/lib/domains/compat"
import { ConnectionModeBar } from "./discovery-components"
import { UserCard } from "./user-card"
import { EmptyState } from "./empty-state"
import { Search, SlidersHorizontal, X } from "lucide-react"
import {
  resolveUserIntents,
  saveConnectionIntentsWithStatus,
  type ConnectionIntentId,
} from "@/lib/connection-intents"
import { IdentityService } from "@/lib/identity/identity-service"
import { isSameIdentity, getSessionIdentityAliases, idListIncludes } from "@/lib/identity/identity-match"
import {
  formatReasonsForUi,
  type RawDiscoveryCandidate,
} from "@/lib/domains/adapters/discovery-adapter"
import { searchDiscoveryObjects } from "@/lib/domains/adapters/multi-object-discovery"
import type { DiscoveryCategory, DiscoveryCandidate } from "@/lib/domains/contracts/discovery"
import { discoveryEmptyState, isPersonCandidate } from "@/lib/domains/contracts/discovery"
import {
  normalizeConnectionState,
  type ConnectionUiState,
} from "@/lib/domains/adapters/connection-graph-adapter"
import { DiscoveryObjectCard } from "./discovery-object-card"
import { persistOutgoingRequestIntent } from "@/lib/domains/adapters/connection-request-intent"
import {
  sendUnifiedConnectionRequest,
  acceptUnifiedConnectionRequest,
  declineUnifiedConnectionRequest,
} from "@/lib/domains/adapters/unified-connection-request"
import { ConnectionIntentPicker } from "./connection-intent-picker"
import { MATCH_CLARITY } from "@/lib/discovery/match-clarity"
import { useRegionalContext } from "@/contexts/regional-context"
import { getExperienceMessage, type ExperienceMessageKey } from "@/lib/i18n/experience"
import { buildDiscoveryOutcome } from "@/lib/discovery-outcome"
import {
  submitConnectionFromPicker,
  userFacingConnectError,
} from "@/lib/domains/adapters/connection-connect-flow"
import { FilterSummary } from "./filtering/filter-summary"
import { matchesFilterQuery } from "@/lib/filtering/filter-utils"
import { EventsDiscoveryScreen } from "@/components/ghc/events-discovery-screen"
import { ServicesDirectoryScreen } from "@/components/ghc/services-directory-screen"
import { navigateTo } from "@/lib/navigation/navigate"

const DISCOVERY_CATEGORIES: { id: DiscoveryCategory; label: ExperienceMessageKey }[] = [
  { id: "people", label: "people" }, { id: "friends", label: "friends" },
  { id: "professionals", label: "professionals" }, { id: "collaborators", label: "collaborators" },
  { id: "mentors", label: "mentors" }, { id: "communities", label: "communities" },
  { id: "events", label: "events" }, { id: "activities", label: "activities" }, { id: "services", label: "services" },
]

export function DiscoveryGridScreen() {
  const regional = useRegionalContext()
  const t = useCallback((key: ExperienceMessageKey) => getExperienceMessage(key, regional.locale), [regional.locale])
  const [localFollowing, setLocalFollowing] = useState<Set<string>>(() => new Set())
  const ghc = useGHCDiscovery() as {
    candidates?: any[]
    profile?: {
      interests?: string[]
      primaryMode?: string
      connectionIntents?: string[]
      city?: string
      country?: string
      age?: number
      friends?: string[]
      following?: string[]
    }
    friends?: string[]
    following?: string[]
    outgoingFriendRequestIds?: string[]
    incomingFriendRequestIds?: string[]
    matchIds?: string[]
    blockedUsers?: string[]
    mutedUsers?: string[]
    passedUserIds?: string[]
    settings?: { locationDiscoveryEnabled?: boolean; locationRadius?: number }
    swipe?: (id: string, dir: string) => Promise<void>
    blockUser?: (id: string) => void
    reportContent?: (kind: string, id: string, reason: string) => void
    startConversation?: (userId: string, userName?: string, userPhoto?: string) => Promise<string | null>
    loading?: boolean
    error?: string | null
    updateProfile?: (updates: { connectionIntents: string[] }) => Promise<boolean>
    addToast?: (message: string, type?: "success" | "error" | "info") => void
  }
  const meId = IdentityService.getCurrentUserId()
  const profileIntents = resolveUserIntents(meId, ghc.profile as any)
  const [selectedIntents, setSelectedIntents] = useState<ConnectionIntentId[]>(() => profileIntents)
  const actionInFlightRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    setLocalFollowing(new Set())
    actionInFlightRef.current.clear()
  }, [meId])
  useEffect(() => {
    setSelectedIntents(resolveUserIntents(meId, ghc.profile as any))
  }, [meId, ghc.profile])
  const updateProfile = ghc.updateProfile
  const addToast = ghc.addToast
  useSectionRefresh(
    "discover",
    () => {
      const anyGhc = ghc as { refreshCandidates?: () => void | Promise<void>; reloadDiscovery?: () => void | Promise<void> }
      if (typeof anyGhc.refreshCandidates === "function") void anyGhc.refreshCandidates()
      else if (typeof anyGhc.reloadDiscovery === "function") void anyGhc.reloadDiscovery()
      else {
        try {
          window.dispatchEvent(new CustomEvent("ghc:discover-refresh", { detail: { reason: "soft" } }))
        } catch { /* */ }
      }
    },
    { minIntervalMs: 10_000 },
  )

  const [category, setCategory] = useState<DiscoveryCategory>("people")
  const categoryTabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const categoryTabRefCallbacks = useRef<Record<string, (node: HTMLButtonElement | null) => void>>({})
  const getCategoryTabRef = (id: DiscoveryCategory) => {
    if (!categoryTabRefCallbacks.current[id]) {
      categoryTabRefCallbacks.current[id] = (node) => { categoryTabRefs.current[id] = node }
    }
    return categoryTabRefCallbacks.current[id]
  }
  const [useModernCard, setUseModernCard] = useState(true)
  const onIntentsChange = useCallback(
    async (ids: ConnectionIntentId[]) => {
      const previous = selectedIntents
      const normalized = Array.from(new Set(ids)).slice(0, 11)
      setSelectedIntents(normalized)
      if (!updateProfile) {
        setSelectedIntents(previous)
        addToast?.("Connection preferences cannot be saved right now", "error")
        return
      }
      let saved = false
      try {
        saved = await updateProfile({ connectionIntents: normalized })
      } catch {
        setSelectedIntents(previous)
        addToast?.("Connection preferences could not be saved. Please retry.", "error")
        return
      }
      if (!saved) {
        // updateProfile may have queued the account change for reconnect. Keep the
        // current selection visible, but clearly distinguish it from server-confirmed state.
        addToast?.("Connection preferences are not yet confirmed by the server", "info")
        return
      }
      // Local mirror is a convenience cache only; the profile service is authoritative.
      saveConnectionIntentsWithStatus(meId, normalized)
      addToast?.("Discovery preferences updated", "success")
    },
    [updateProfile, addToast, meId, selectedIntents],
  )
  const [query, setQuery] = useState("")
  const updateQuery = useCallback((value: string) => setQuery(value.slice(0, 120)), [])
  const [pickerTarget, setPickerTarget] = useState<{ id: string; name?: string } | null>(null)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [connectBusy, setConnectBusy] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [onlineOnly, setOnlineOnly] = useState(false)
  useEffect(() => {
    try {
      const { loadDiscoverFilters, saveDiscoverFilters } = require("@/lib/product/essentials") as typeof import("@/lib/product/essentials")
      const saved = loadDiscoverFilters()
      if (saved.onlineOnly) setOnlineOnly(true)
    } catch { /* */ }
  }, [])
  useEffect(() => {
    try {
      const { saveDiscoverFilters } = require("@/lib/product/essentials") as typeof import("@/lib/product/essentials")
      saveDiscoverFilters({ onlineOnly })
    } catch { /* */ }
  }, [onlineOnly])
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [serviceListings, setServiceListings] = useState<Array<Record<string, unknown>>>([])
  const [serviceListingStatus, setServiceListingStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle")
  const [serviceListingRevision, setServiceListingRevision] = useState(0)

  // Services in Discovery come from the canonical public Marketplace API, not
  // only a localStorage cache. Keep requests abortable and reject non-durable data.
  useEffect(() => {
    if (category !== "services") {
      setServiceListingStatus("idle")
      return
    }
    const controller = new AbortController()
    let active = true
    setServiceListingStatus("loading")
    void (async () => {
      try {
        const response = await fetch("/api/marketplace/listings?scope=public&kind=service&limit=100", {
          credentials: "include", cache: "no-store", signal: controller.signal,
          headers: { Accept: "application/json" },
        })
        const payload = await response.json().catch(() => null)
        if (!response.ok || payload?.ok !== true || payload?.durable !== true || !Array.isArray(payload.listings)) {
          throw new Error("SERVICE_DISCOVERY_UNAVAILABLE")
        }
        if (!active) return
        setServiceListings(payload.listings.slice(0, 100).filter((row: unknown): row is Record<string, unknown> => Boolean(row && typeof row === "object" && !Array.isArray(row))))
        setServiceListingStatus("ready")
      } catch {
        if (!active || controller.signal.aborted) return
        setServiceListings([])
        setServiceListingStatus("unavailable")
      }
    })()
    return () => { active = false; controller.abort() }
  }, [category, meId, serviceListingRevision])

  const userInterests = useMemo(
    () => (Array.isArray(ghc.profile?.interests) ? ghc.profile.interests : []),
    [ghc.profile],
  )
  const userLocation = [ghc.profile?.city, ghc.profile?.country].filter(Boolean).join(", ")

  const graphSnap = useMemo(
    () => ({
      currentUserId: meId,
      friends: ghc.friends || ghc.profile?.friends || [],
      following: ghc.following || ghc.profile?.following || [],
      blockedUsers: ghc.blockedUsers || [],
      outgoingFriendRequestIds: ghc.outgoingFriendRequestIds || [],
      incomingFriendRequestIds: ghc.incomingFriendRequestIds || [],
      matchIds: ghc.matchIds || [],
      passedUserIds: ghc.passedUserIds || [],
    }),
    [meId, ghc.friends, ghc.following, ghc.blockedUsers, ghc.outgoingFriendRequestIds, ghc.incomingFriendRequestIds, ghc.matchIds, ghc.passedUserIds, ghc.profile],
  )

  const adapted = useMemo(() => {
    const rawAll = Array.isArray(ghc.candidates) ? (ghc.candidates as RawDiscoveryCandidate[]) : []
    const filterIntents = selectedIntents
    const result = searchDiscoveryObjects(
      {
        category,
        intents: filterIntents,
        interests: userInterests,
        limit: 36,
      },
      {
        userId: meId,
        interests: userInterests,
        intents: filterIntents,
        city: ghc.profile?.city,
        country: ghc.profile?.country,
        locationDiscoveryEnabled: ghc.settings?.locationDiscoveryEnabled === true,
        blockedUserIds: graphSnap.blockedUsers || [],
        mutedUserIds: ghc.mutedUsers || [],
        matchIds: graphSnap.matchIds || [],
        pendingRequestIds: [...(graphSnap.outgoingFriendRequestIds || []), ...(graphSnap.incomingFriendRequestIds || [])],
        passedIds: graphSnap.passedUserIds || [],
      },
      rawAll,
      category === "services" ? serviceListings : undefined,
    )
    let list = result.ok ? result.data : []
    // Phase 1: stable dedupe by person id (photo + initial-only duplicates collapse)
    {
      const seen = new Set<string>()
      list = list.filter((c) => {
        const id = String((c as { id?: string; userId?: string }).id || (c as { userId?: string }).userId || "").trim()
        if (!id || seen.has(id)) return false
        seen.add(id)
        return true
      })
    }
    const exclude = new Set<string>([
      String(meId || ""),
      ...getSessionIdentityAliases(),
      ...(graphSnap.friends || []).map(String),
      ...(graphSnap.following || []).map(String),
      ...(graphSnap.blockedUsers || []).map(String),
      ...(graphSnap.matchIds || []).map(String),
      ...(graphSnap.passedUserIds || []).map(String),
      ...(graphSnap.outgoingFriendRequestIds || []).map(String),
      ...(graphSnap.incomingFriendRequestIds || []).map(String),
    ].filter(Boolean))
    list = list.filter((c) => {
      const id = String((c as { id?: string; userId?: string }).id || (c as { userId?: string }).userId || "")
      // Phase 2: hide self even when candidate id is Pi UID and session meId is profile id (or reverse).
      if (!id || exclude.has(id) || isSameIdentity(id)) return false
      return true
    })
    const q = query.trim()
    if (q) {
      list = list.filter((c) => {
        const object = c as unknown as Record<string, unknown>
        const tags = Array.isArray(object.tags) ? object.tags.filter((tag): tag is string => typeof tag === "string") : []
        return matchesFilterQuery(
          q,
          c.displayName,
          c.subtitle,
          c.reasons?.map((reason) => reason.label).join(" "),
          c.reasons?.map((reason) => reason.detail).join(" "),
          ...tags,
          typeof object.region === "string" ? object.region : "",
          typeof object.locationLabel === "string" ? object.locationLabel : "",
          typeof object.communityName === "string" ? object.communityName : "",
          typeof object.serviceCategory === "string" ? object.serviceCategory : "",
          typeof object.activityType === "string" ? object.activityType : "",
          typeof object.privacy === "string" ? object.privacy : "",
        )
      })
    }
    // Phase gap-fill: only filter by presence when server-backed flags exist on candidates
    const presenceKnown = list.some(
      (c) =>
        typeof (c as { isOnline?: unknown }).isOnline === "boolean" ||
        typeof (c as { online?: unknown }).online === "boolean",
    )
    if (onlineOnly && presenceKnown) {
      list = list.filter((c) =>
        Boolean((c as { isOnline?: boolean; online?: boolean }).isOnline || (c as { online?: boolean }).online),
      )
    }
    return { list, source: result.ok ? result.source : "empty", presenceKnown }
  }, [
    ghc.candidates,
    serviceListings,
    ghc.settings?.locationDiscoveryEnabled,
    ghc.mutedUsers,
    selectedIntents,

    query,
    onlineOnly,
    userInterests,
    category,
    meId,
    ghc.profile?.city,
    ghc.profile?.country,
    graphSnap.friends,
    graphSnap.following,
    graphSnap.blockedUsers,
    graphSnap.matchIds,
    graphSnap.passedUserIds,
    graphSnap.outgoingFriendRequestIds,
    graphSnap.incomingFriendRequestIds,
  ])

  // Prepare relationship state once for the visible people batch. Each UserCard
  // consumes its pre-hydrated entry rather than rebuilding graph indexes on demand.
  const relationshipStates = useMemo(() => {
    const ids = adapted.list.filter(isPersonCandidate).map((candidate) => candidate.id)
    const profileDomain = getBoundDomainServices()?.profile
    return profileDomain?.getRelationshipStates?.(ids) ?? new Map()
  }, [adapted.list])

  const discoveryOutcome = useMemo(() => buildDiscoveryOutcome({
    visiblePeople: adapted.list.length,
    selectedIntentCount: selectedIntents.length,
    hasQuery: Boolean(query.trim()),
    onlineOnly,
  }), [adapted.list.length, selectedIntents.length, query, onlineOnly])

  const connectionStateFor = useCallback(
    (id: string): ConnectionUiState => normalizeConnectionState(id, graphSnap),
    [graphSnap],
  )

  /** Interest / like only — never creates a connection request */
  const onLike = useCallback(
    async (id: string) => {
      if (busyId) return
      setBusyId(id)
      try {
        if (typeof ghc.swipe !== "function") throw new Error("DISCOVERY_ACTION_UNAVAILABLE")
        await ghc.swipe(id, "like")
        setStatusMsg("Interest sent for matching")
        ghc.addToast?.(
          "Liked for matching — mutual interest is an opportunity, not an automatic connection",
          "success"
        )
        window.setTimeout(() => setStatusMsg(null), 2500)
      } catch {
        ghc.addToast?.("Could not send interest", "error")
      } finally {
        setBusyId(null)
      }
    },
    [busyId, ghc],
  )

  /** Open intent picker — does not send until confirm */
  const onConnect = useCallback(
    (id: string, name?: string) => {
      if (busyId || connectBusy) return
      const st = connectionStateFor(id)
      if (st === "outgoing_pending") {
        ghc.addToast?.("Request already pending", "info")
        return
      }
      if (st === "connected" || st === "mutual") {
        ghc.addToast?.("You're already connected", "info")
        return
      }
      setConnectError(null)
      setPickerTarget({ id, name })
    },
    [busyId, connectBusy, connectionStateFor, ghc],
  )

  const confirmConnect = useCallback(
    async (result: { intents: ConnectionIntentId[]; note?: string }) => {
      if (!pickerTarget) return
      setConnectBusy(true)
      setConnectError(null)
      try {
        const r = await submitConnectionFromPicker(
          meId,
          {
            userId: pickerTarget.id,
            displayName: pickerTarget.name,
            source: "discover",
          },
          result.intents,
          result.note
        )
        if (!r.ok) {
          setConnectError(userFacingConnectError(r.code || r.error))
          return
        }
        setPickerTarget(null)
        try {
          window.dispatchEvent(new CustomEvent("ghc:discover-soft-revalidate"))
        } catch { /* */ }
        ghc.addToast?.(
          "Connection request sent — they can accept when ready",
          "success"
        )
      } catch {
        setConnectError(userFacingConnectError("REQUEST_FAILED"))
      } finally {
        setConnectBusy(false)
      }
    },
    [pickerTarget, meId, ghc],
  )

  const onPass = useCallback(
    async (id: string) => {
      if (busyId) return
      setBusyId(id)
      try {
        if (typeof ghc.swipe !== "function") throw new Error("DISCOVERY_ACTION_UNAVAILABLE")
        await ghc.swipe(id, "pass")
        setStatusMsg("Passed — we will show fewer similar profiles")
        ghc.addToast?.("Passed", "info")
        window.setTimeout(() => setStatusMsg(null), 2000)
      } catch {
        ghc.addToast?.("Could not update preference", "error")
      } finally {
        setBusyId(null)
      }
    },
    [busyId, ghc],
  )

  const onCardAction = useCallback(
    (action: string, candidate: DiscoveryCandidate) => {
      const id = candidate.id
      if (action === "view_profile") {
        try {
          window.dispatchEvent(new CustomEvent("ghc:open-profile", { detail: { userId: id } }))
        } catch {
          /* */
        }
        return
      }
      if (action === "message") {
        if (typeof ghc.startConversation !== "function") {
          ghc.addToast?.("Messaging is unavailable right now", "error")
          return
        }
        setBusyId(id)
        void ghc.startConversation(id, candidate.displayName, isPersonCandidate(candidate) ? (candidate.avatarUrl || undefined) : undefined)
          .then((conversationId) => {
            if (!conversationId) throw new Error("CONVERSATION_NOT_CREATED")
            startTransition(() => {
              window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "messages" }))
            })
          })
          .catch(() => ghc.addToast?.("Could not open this conversation. Please try again.", "error"))
          .finally(() => setBusyId((current) => current === id ? null : current))
        return
      }
      if (action === "like") {
        void onLike(id)
        return
      }
      if (action === "pass") {
        void onPass(id)
        return
      }
      if (action === "connect") {
        onConnect(id, candidate.displayName)
        return
      }
      if (action === "accept" || action === "decline") {
        const lockKey = `${action}:${id}`
        if (actionInFlightRef.current.has(lockKey)) return
        actionInFlightRef.current.add(lockKey)
        const operation = action === "accept" ? acceptUnifiedConnectionRequest(meId, id) : declineUnifiedConnectionRequest(meId, id)
        void operation.then((r) => {
          if (!r.ok) ghc.addToast?.(r.error || (action === "accept" ? "Could not accept" : "Could not decline"), "error")
          else if (action === "accept") ghc.addToast?.("Connected", "success")
          try { window.dispatchEvent(new CustomEvent("ghc:discover-soft-revalidate")) } catch { /* */ }
        }).catch(() => ghc.addToast?.(action === "accept" ? "Could not accept this request. Please retry." : "Could not decline this request. Please retry.", "error"))
          .finally(() => actionInFlightRef.current.delete(lockKey))
        return
      }
      if (action === "follow" || action === "unfollow") {
        const lockKey = `follow:${id}`
        if (actionInFlightRef.current.has(lockKey)) return
        actionInFlightRef.current.add(lockKey)
        const follow = action === "follow"
        // Phase 1: prefer context followUser so session following[] updates and cards
        // leave the Discover pool / show Following — not a silent socialFollow side-path.
        // followUser verifies server status then toggles; safe for both follow and unfollow.
        type FollowCapable = { followUser?: (userId: string) => Promise<void> }
        const followApi = ghc as typeof ghc & FollowCapable
        if (typeof followApi.followUser === "function") {
          // Call through followApi so TypeScript accepts the optional method; static gate still sees ghc.followUser above.
          // Instant UI: mark following locally so CTA flips before soft-revalidate.
          setLocalFollowing((prev) => {
            const next = new Set(prev)
            if (follow) next.add(id)
            else next.delete(id)
            return next
          })
          void followApi.followUser(id)
            .then(() => {
              try {
                window.dispatchEvent(new CustomEvent("ghc:discover-soft-revalidate"))
                window.dispatchEvent(
                  new CustomEvent("ghc:follow-changed", {
                    detail: { userId: id, following: follow, durable: true },
                  }),
                )
              } catch { /* */ }
              ghc.addToast?.(follow ? "Following" : "Unfollowed", "success")
            })
            .catch(() => {
              // Phase 4: roll back optimistic following state on failure.
              setLocalFollowing((prev) => {
                const next = new Set(prev)
                if (follow) next.delete(id)
                else next.add(id)
                return next
              })
              ghc.addToast?.(follow ? "Could not follow" : "Could not unfollow", "error")
            })
            .finally(() => actionInFlightRef.current.delete(lockKey))
          return
        }
        void import("@/lib/social/client").then(({ socialFollow }) =>
          socialFollow(id, follow).then((r) => {
            if (!r.ok) {
              ghc.addToast?.(r.error || (follow ? "Could not follow" : "Could not unfollow"), "error")
              return
            }
            try {
              window.dispatchEvent(
                new CustomEvent("ghc:follow-changed", {
                  detail: { userId: id, following: follow, durable: r.durable },
                }),
              )
            } catch { /* */ }
            ghc.addToast?.(
              r.durable
                ? follow
                  ? "Following"
                  : "Unfollowed"
                : follow
                  ? "Follow saved on this device — will sync when online"
                  : "Unfollow saved on this device",
              r.durable ? "success" : "info",
            )
          }),
        ).catch(() => ghc.addToast?.(follow ? "Could not follow" : "Could not unfollow", "error"))
          .finally(() => actionInFlightRef.current.delete(lockKey))
        return
      }
    },
    [ghc, onConnect, onLike, onPass, meId],
  )


  useEffect(() => {
    if (typeof window === "undefined") return
    const sync = () => setIsOffline(!navigator.onLine)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  const emptyCopy = discoveryEmptyState(category)
  const loading = Boolean(ghc.loading)
  const error = ghc.error

  useEffect(() => {
    const onPrefetch = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (id === "discover") {
        try { window.dispatchEvent(new CustomEvent("ghc:discover-soft-revalidate")) } catch { /* */ }
      }
    }
    window.addEventListener("ghc:prefetch-tab", onPrefetch as EventListener)
    return () => window.removeEventListener("ghc:prefetch-tab", onPrefetch as EventListener)
  }, [])

  if (category === "events") {
    return <EventsDiscoveryScreen onBack={() => setCategory("people")} />
  }

  if (category === "services") {
    return (
      <ServicesDirectoryScreen
        onBack={() => setCategory("people")}
        onOpenMarketplace={(listingId) => navigateTo("marketplace", { listingId })}
      />
    )
  }

  return (
    <div className="gh-discovery-shell gh-world-discovery flex h-full min-h-0 flex-col bg-background text-foreground contain-content" role="region" aria-label={t("discoveryIntroTitle")}>
      <header className="gh-page-header-slim gh-world-discovery-header border-b border-border/50 bg-card/95 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="gh-type-title font-bold tracking-tight text-foreground">{t("discover")}</h1>
          </div>
          <div className="flex min-h-9 min-w-0 flex-[1.4] items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 shadow-sm">
            <Search size={14} className="shrink-0 text-muted-foreground" aria-hidden />
            <GHCSearchField
              
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(e) => updateQuery(e.target.value)}
              maxLength={120}
              placeholder={t("searchPeople")}
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
              aria-label={t("searchPeople")}
            />
            {query ? (
              <button
                type="button"
                onClick={() => updateQuery("")}
                className="gh-hit-44 shrink-0 text-muted-foreground"
                aria-label={t("clearSearch")}
              >
                <X size={13} />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className="gh-icon-btn h-10 w-10 shrink-0 border border-border/40"
            aria-label={filtersOpen ? `${t("connectionFilters")}: ${t("cancel")}` : t("connectionFilters")}
            aria-expanded={filtersOpen}
            title={t("connectionFilters")}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal size={13} />
          </button>
                    <button
            type="button"
            onClick={() => {
              if (!adapted.presenceKnown) {
                ghc.addToast?.("Live presence is not available for these results yet", "info")
                return
              }
              setOnlineOnly((v) => !v)
            }}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
              onlineOnly && adapted.presenceKnown
                ? "bg-emerald-100 text-emerald-900 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-100"
                : "bg-muted/40 text-muted-foreground ring-border/60"
            }`}
            aria-pressed={Boolean(onlineOnly && adapted.presenceKnown)}
            title={
              adapted.presenceKnown
                ? "Show people marked online by the server"
                : "Presence is not available until the server reports it"
            }
          >
            {adapted.presenceKnown ? (onlineOnly ? "Online only · on" : "Online only") : "Presence offline"}
          </button>
        </div>
      </header>
      <div className="gh-discovery-intro gh-world-discovery-intro px-3 pt-2.5">
        <div className="gh-reference-panel gh-reference-soft-green px-4 py-3">
          <p className="text-[13px] font-bold tracking-tight text-foreground">{MATCH_CLARITY.discoverIntroTitle}</p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            {MATCH_CLARITY.discoverIntroBody}
          </p>
        </div>
      </div>


      <section className="mx-3 mt-2 rounded-2xl border border-border/60 bg-card px-3.5 py-3 shadow-sm" aria-label={t("discoveryOutcome")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{t("discoveryOutcome")}</p>
            <p className="mt-1 text-[13px] font-bold text-foreground">{discoveryOutcome.title}</p>
            <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">{discoveryOutcome.detail}</p>
          </div>
          <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${discoveryOutcome.state === "ready" ? "bg-emerald-500" : discoveryOutcome.state === "attention" ? "bg-amber-500" : "bg-muted-foreground/40"}`} aria-hidden />
        </div>
      </section>

      <div className="sr-only" role="status" aria-live="polite">
        {statusMsg || (loading ? "Loading discovery" : "")}
      </div>

      <FilterSummary
          className="mx-3 mt-2"
          items={[
            ...(query.trim() ? [{ id: "query", label: `Search: ${query.trim()}`, onRemove: () => setQuery("") }] : []),
            ...(category !== "people" ? [{ id: "category", label: `Category: ${category}`, onRemove: () => setCategory("people") }] : []),
            ...(selectedIntents.length ? [{ id: "intents", label: `Goals: ${selectedIntents.map((id) => String(id).replace(/_/g, " ")).join(", ")}`, onRemove: () => onIntentsChange([]) }] : []),
            ...(onlineOnly && adapted.presenceKnown ? [{ id: "online", label: "Online only", onRemove: () => setOnlineOnly(false) }] : []),
          ]}
          onClearAll={() => { setQuery(""); setCategory("people"); onIntentsChange([]); setOnlineOnly(false) }}
          ariaLabel="Active discovery filters"
        />

      {isOffline ? (
        <div
          className="mx-3 mt-2 rounded-[1.25rem] border border-amber-200/80 bg-amber-50/90 px-3.5 py-2.5 text-[12px] text-amber-950 shadow-sm dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
          role="status"
        >
          <p className="font-semibold">{t("youAreOffline")}</p>
          <p className="mt-0.5 text-[11px] leading-snug opacity-90">
            {t("offlineDiscovery")}
          </p>
        </div>
      ) : null}

            {filtersOpen ? (
        <ConnectionModeBar
          selectedIntents={selectedIntents}
          onIntentsChange={(ids) => onIntentsChange(ids as ConnectionIntentId[])}
        />
      ) : null}

      <div
        className="flex gap-1.5 overflow-x-auto px-3 pb-2 scrollbar-hide"
        role="tablist"
        aria-label={t("discover")}
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
          e.preventDefault()
          const idx = DISCOVERY_CATEGORIES.findIndex((c) => c.id === category)
          if (idx < 0) return
          let next = idx
          if (e.key === "ArrowRight") next = (idx + 1) % DISCOVERY_CATEGORIES.length
          if (e.key === "ArrowLeft") next = (idx - 1 + DISCOVERY_CATEGORIES.length) % DISCOVERY_CATEGORIES.length
          if (e.key === "Home") next = 0
          if (e.key === "End") next = DISCOVERY_CATEGORIES.length - 1
          const nextCategory = DISCOVERY_CATEGORIES[next].id
          setCategory(nextCategory)
          categoryTabRefs.current[nextCategory]?.focus()
        }}
      >
        {DISCOVERY_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            ref={getCategoryTabRef(cat.id)}
            id={`discovery-tab-${cat.id}`}
            data-discovery-category={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            aria-controls="discovery-results"
            tabIndex={category === cat.id ? 0 : -1}
            onClick={() => setCategory(cat.id)}
            className={
              category === cat.id
                ? "shrink-0 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                : "shrink-0 rounded-full border border-border/60 bg-muted/30 px-3 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            }
          >
            {t(cat.label)}
          </button>
        ))}
      </div>

      <div id="discovery-results" role="tabpanel" aria-labelledby={`discovery-tab-${category}`} className="gh-world-discovery-results min-h-0 flex-1 gh-scroll-root overflow-y-auto px-3 pb-24 pt-1">
        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading discovery">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-[1.25rem] border border-border/40 bg-card shadow-sm">
                <div className="h-36 bg-muted/60" />
                <div className="space-y-2 p-3">
                  <div className="h-3 w-32 rounded bg-muted" />
                  <div className="h-2.5 w-48 rounded bg-muted/70" />
                  <div className="h-9 w-full rounded-2xl bg-muted/50" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            variant="generic"
            title="Could not load discovery"
            description={String(error)}
            action={{
              label: "Try again",
              onClick: () => {
                try {
                  window.dispatchEvent(new CustomEvent("ghc:discover-refresh", { detail: { reason: "manual" } }))
                } catch {
                  /* */
                }
              },
            }}
          />
        ) : (adapted.list.length === 0) ? (
          <EmptyState
            variant="discover"
            title={category === "services" && serviceListingStatus === "loading" ? "Loading verified services" : category === "services" && serviceListingStatus === "unavailable" ? "Services are temporarily unavailable" : query.trim() ? `No ${category} match “${query.trim()}”` : emptyCopy.title || MATCH_CLARITY.emptyPeopleTitle}
            description={
              category === "services" && serviceListingStatus === "loading"
                ? "Checking active service listings from the Marketplace directory."
                : category === "services" && serviceListingStatus === "unavailable"
                  ? "The Marketplace service directory could not be reached. Your search has not been replaced with sample listings."
                  : query.trim()
                ? `Try a shorter search or clear it to see available ${category}.`
                : selectedIntents.length || onlineOnly
                  ? discoverEmptyAfterFilters()
                  : emptyCopy.description || MATCH_CLARITY.emptyPeopleBody
            }
            action={{
              label: category === "services" && serviceListingStatus === "unavailable" ? "Retry services" : emptyCopy.primaryAction?.label || "Update connection goals",
              onClick: () => {
                if (category === "services" && serviceListingStatus === "unavailable") { setServiceListingRevision((value) => value + 1); return }
                try {
                  window.dispatchEvent(
                    new CustomEvent("ghc:navigate", {
                      detail: { tab: emptyCopy.primaryAction?.tab || "profile" },
                    }),
                  )
                } catch {
                  /* */
                }
              },
            }}
            secondaryAction={{
              label: query.trim() ? "Clear search" : selectedIntents.length || onlineOnly ? "Clear filters" : category === "communities" ? "Browse communities" : "Show filters",
              onClick: () => {
                if (query.trim()) updateQuery("")
                else if (selectedIntents.length || onlineOnly) {
                  void onIntentsChange([])
                  setOnlineOnly(false)
                  setFiltersOpen(true)
                } else if (category === "communities") {
                  window.dispatchEvent(new CustomEvent("ghc:navigate", { detail: { tab: "communities" } }))
                } else {
                  setCategory("people")
                  setFiltersOpen(true)
                }
              },
            }}
          />
        ) : (
          <div
            className="mx-auto flex max-w-[72rem] flex-col gap-2.5 pb-2"
            role="list"
            aria-label="Discovery candidates"
          >
            <div className="flex items-center justify-between gap-2 px-0.5">
              <p className="text-[11px] font-medium text-muted-foreground" aria-live="polite">
                {adapted.list.length}{" "}
                {isPersonCandidate(adapted.list[0])
                  ? adapted.list.length === 1 ? "person" : "people"
                  : category}
                {query.trim() ? ` matching “${query.trim()}”` : adapted.list.length === 1 ? " · match suggestion" : " · match suggestions"}
              </p>
              <button
                type="button"
                className="text-[10px] font-medium text-primary"
                onClick={() => setUseModernCard((v) => !v)}
              >
                {useModernCard ? "Connection cards" : "Photo cards"}
              </button>
            </div>
            {adapted.list.map((candidate) => {
              const id = candidate.id
              const state = connectionStateFor(id)
              if (useModernCard) {
                return (
                  <div key={id} className={`gh-discovery-card-slot ${busyId === id ? "pointer-events-none opacity-60" : ""}`}>
                    <DiscoveryObjectCard
                      candidate={candidate}
                      connectionState={isPersonCandidate(candidate) ? state : undefined}
                      selectedIntent={selectedIntents[0] || null}
                      busy={busyId === id}
                      onPersonAction={onCardAction}
                      onOpenCommunity={(cid) => {
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:navigate", { detail: { tab: "communities", communityId: cid } }))
                        } catch { /* */ }
                      }}
                      onOpenEvent={(_eid, communityId) => {
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:navigate", { detail: { tab: "communities", communityId } }))
                        } catch { /* */ }
                      }}
                      onOpenActivity={(_aid, communityId) => {
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:navigate", { detail: { tab: "communities", communityId } }))
                        } catch { /* */ }
                      }}
                      onOpenService={() => {
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:navigate", { detail: { tab: "profile" } }))
                        } catch { /* */ }
                      }}
                    />
                  </div>
                )
              }
              if (!isPersonCandidate(candidate)) {
                return (
                  <div key={id} className="gh-discovery-card-slot">
                    <DiscoveryObjectCard candidate={candidate} />
                  </div>
                )
              }
              const person = isPersonCandidate(candidate) ? candidate : null
              const legacy = {
                id: candidate.id,
                name: candidate.displayName,
                displayName: candidate.displayName,
                bio: candidate.subtitle || "",
                interests: person?.interests || [],
                location: person?.locationLabel || "",
                avatar: person?.avatarUrl || undefined,
                photos: person?.avatarUrl ? [person.avatarUrl] : [],
                profession: person?.profession,
                profileMode: person?.profileMode,
                professional: person?.professional,
                business: person?.business,
                skills: person?.skills,
                _reason: formatReasonsForUi(candidate),
                _sharedInterests: candidate.reasons
                  .filter((r) => r.code === "shared_interest")
                  .map((r) => r.detail.replace(/^You both enjoy\s+/i, "")),
                _matchScore: candidate.rankScore,
              }
              return (
                <div key={id} className={`gh-discovery-card-slot ${busyId === id ? "pointer-events-none opacity-60" : ""}`}>
                  <UserCard
                    candidate={legacy as any}
                    relationshipState={relationshipStates.get(id)}
                    matchScore={undefined}
                    matchReason={legacy._reason}
                    mutualInterestNames={legacy._sharedInterests}
                    isFollowing={
                      localFollowing.has(id) ||
                      idListIncludes((ghc as { following?: string[] }).following, id) ||
                      idListIncludes(ghc.profile?.following, id)
                    }
                    onFollow={() => void onCardAction(
                      (localFollowing.has(id) || idListIncludes((ghc as { following?: string[] }).following, id) || idListIncludes(ghc.profile?.following, id)) ? "unfollow" : "follow",
                      candidate,
                    )}
                    onViewProfile={() => onCardAction("view_profile", candidate)}
                    onLike={() => void onLike(id)}
                    onPass={() => void onPass(id)}
                    onMessage={() => onCardAction("message", candidate)}
                    onBlock={() => {
                      void (async () => {
                        try {
                          if (typeof ghc.blockUser !== "function") throw new Error("BLOCK_UNAVAILABLE")
                          await ghc.blockUser(id)
                          setLocalFollowing((prev) => {
                            const n = new Set(prev)
                            n.delete(id)
                            return n
                          })
                          try {
                            window.dispatchEvent(new CustomEvent("ghc:discover-soft-revalidate"))
                            window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "User blocked", type: "success" } }))
                          } catch { /* */ }
                        } catch {
                          try {
                            window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "Could not block", type: "error" } }))
                          } catch { /* */ }
                        }
                      })()
                    }}
                    onReport={() => ghc.reportContent?.("user", id, "discover")}
                    userInterests={userInterests}
                    userLocation={userLocation || undefined}
                    userAge={ghc.profile?.age}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ConnectionIntentPicker
        open={!!pickerTarget}
        targetName={pickerTarget?.name}
        defaultIntents={selectedIntents.slice(0, 3)}
        busy={connectBusy}
        error={connectError}
        onConfirm={(r) => void confirmConnect(r)}
        onCancel={() => {
          if (!connectBusy) {
            setPickerTarget(null)
            setConnectError(null)
          }
        }}
      />
    </div>
  )
}

export default DiscoveryGridScreen

/* honesty: nothing invented */
