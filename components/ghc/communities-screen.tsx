"use client"

import { GHCSearchField } from "./filtering/ghc-search-field"
import { isDemoDataAllowed } from "@/lib/demo-data-policy"

import { IdentityService } from "@/lib/identity/identity-service"
import { isSameIdentity, idListIncludes } from "@/lib/identity/identity-match"
import { loadPersistedCommunities, isCommunityConversationRow } from "@/lib/domains/community-persistence"

/**
 * Communities tab — My communities vs Discover (0.58 community polish).
 * Domain-backed join/create; Board is the product surface (hub).
 * Cards use elevated surfaces + clearer My vs Discover hierarchy.
 */

import { useCallback, useEffect, useMemo, useState, useRef } from "react"
import { useSectionRefresh } from "@/hooks/use-section-refresh"
import { useAccountFilterState } from "@/hooks/use-account-filter-state"
import { FilterSummary } from "./filtering/filter-summary"
import { FilterPanel } from "./filtering/filter-panel"
import { FilterResultState } from "./filtering/filter-result-state"
import { matchesFilterQuery } from "@/lib/filtering/filter-utils"
import {
  Plus,
  Search,
  X,
  Users,
  Compass,
  Sparkles,
  MapPin,
  ArrowLeft,
  Shield,
  MailOpen,
} from "lucide-react"
import { useGHCMessaging } from "@/contexts/ghc-context"
import { useRegionalContext } from "@/contexts/regional-context"
import { getProductMessage } from "@/lib/i18n/product"
import { getWorkflowMessage } from "@/lib/i18n/workflows"
import { onCloseTransientUI } from "@/lib/transient-ui"
import { useScrollHeader } from "@/lib/use-scroll-header"
import { navigateTo } from "@/lib/navigation/navigate"
import { GroupCard } from "./group-card"
import { CreateGroupModal, type CreateGroupFormData } from "./create-group-modal"
import { privacyJoinHint, formatCommunityRole, normalizeCommunityRole } from "@/lib/community/role-labels"
import {
  matchesPrivacyFilter,
  normalizeCommunityPrivacy,
  privacyFilterLabel,
  sortCommunityRows,
  communityMemberCount,
  communityUnreadCount,
  type CommunityPrivacyFilter,
} from "@/lib/community/discovery"
import { resolveJoinCta } from "@/lib/community/join-status"
import { communityAccountStorageKey, parseCommunityBoardCache, parseCommunityJoinedIds } from "@/lib/community/account-scoped-cache"
import { PremiumCommunityHub } from "./premium-community-hub"
import { CollapsingAppHeader } from "./collapsing-app-header"
import { PremiumSurfaceActions } from "./premium-surface-actions"
import { EmptyState } from "./empty-state"
import { CommunityJoinReasonPicker } from "./community-join-reason-picker"
import {
  resolveMembershipState,
  saveLocalJoinReasons,
  userFacingJoinError,
  primaryMembershipAction,
} from "@/lib/domains/adapters/community-membership-adapter"
import {
  isCommunityMemberWithOptionalCache,
  allowLocalBoardFallback,
  communityLocalCacheAllowed,
} from "@/lib/domains/adapters/community-ui-authority"
import type { CommunityJoinReasonId } from "@/lib/domains/contracts/communities"

type DirectoryTab = "my" | "managed" | "invitations" | "discover"
type CommunityAttentionFilter = "all" | "board" | "chat" | "requests"
type CommunityFilterPrefs = { searchQuery: string; sortBy: "recent" | "active" | "unread" | "name"; privacyFilter: "all" | "public" | "request" | "invite"; categoryFilter: string; communityAttentionFilter: CommunityAttentionFilter }
const DEFAULT_COMMUNITY_FILTERS: CommunityFilterPrefs = { searchQuery: "", sortBy: "recent", privacyFilter: "all", categoryFilter: "all", communityAttentionFilter: "all" }
function validateCommunityFilters(value: unknown): CommunityFilterPrefs {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {}
  return {
    searchQuery: typeof raw.searchQuery === "string" ? raw.searchQuery.slice(0, 120) : "",
    sortBy: ["recent", "active", "unread", "name"].includes(String(raw.sortBy)) ? raw.sortBy as CommunityFilterPrefs["sortBy"] : "recent",
    privacyFilter: ["all", "public", "request", "invite"].includes(String(raw.privacyFilter)) ? raw.privacyFilter as CommunityFilterPrefs["privacyFilter"] : "all",
    categoryFilter: typeof raw.categoryFilter === "string" ? raw.categoryFilter.slice(0, 64) : "all",
    communityAttentionFilter: ["all", "board", "chat", "requests"].includes(String(raw.communityAttentionFilter)) ? raw.communityAttentionFilter as CommunityAttentionFilter : "all",
  }
}

type CommunityRow = {
  id: string
  conversationType: "group"
  groupName: string
  participantName: string
  participantId: string
  participantPhoto?: string
  groupPhoto?: string
  photo?: string
  lastMessage: string
  lastMessageTime: number
  members: string[]
  createdBy: string
  unreadCount?: number
  boardUnread?: number
  chatUnread?: number
  description?: string
  privacy?: string
  category?: string
  region?: string
  tags?: string[]
  rules?: string[] | string
  welcomeMessage?: string
  kind?: string
  communityId?: string
  boardPosts?: Array<{
    id: string
    communityId: string
    authorId: string
    authorName: string
    body: string
    kind: string
    createdAt: number
    likes: number
    comments: number
    pinned?: boolean
  }>
  pendingJoinRequests?: string[]
  memberCount?: number
  /** User ids invited but not yet members */
  invitedMembers?: string[]
  groupRoles?: Record<string, string>
  isMuted?: boolean
  events?: unknown[]
  announcements?: unknown[]
  invitationId?: string
  invitationCreatedAt?: number
  polls?: unknown[]
}

function buildSeedCommunities(): CommunityRow[] {
  if (!isDemoDataAllowed()) return []
  const now = Date.now()
  return [
    {
      id: "demo-community-lagos-tech",
      conversationType: "group",
      groupName: "Lagos Tech",
      participantName: "Lagos Tech",
      participantId: "demo-lagos-tech",
      lastMessage: "Share wins, questions, and local meetups.",
      lastMessageTime: now - 3600000,
      members: ["sarah", "emma", "jessica", "demo-mod"],
      createdBy: "demo-mod",
      unreadCount: 2,
      boardUnread: 3,
      chatUnread: 2,
      description: "Builders and learners in Lagos — jobs, side projects, and mentorship.",
      privacy: "public",
      category: "Tech",
      region: "Lagos, Nigeria",
      tags: ["Tech", "Lagos", "Mentorship"],
      rules: ["Be respectful", "No spam job blasts", "Help newcomers"],
      welcomeMessage: "Welcome to Lagos Tech — introduce yourself and read the rules.",
      kind: "community",
      communityId: "demo-community-lagos-tech",
      boardPosts: [
        {
          id: "seed-lagos-1",
          communityId: "demo-community-lagos-tech",
          authorId: "demo-mod",
          authorName: "Ada (mod)",
          body: "Welcome! Drop your stack + what you are building this month.",
          kind: "question",
          createdAt: now - 7200000,
          likes: 12,
          comments: 4,
          pinned: true,
        },
        {
          id: "seed-lagos-2",
          communityId: "demo-community-lagos-tech",
          authorId: "sarah",
          authorName: "Sarah",
          body: "Anyone going to the Yaba meetup Saturday?",
          kind: "text",
          createdAt: now - 3600000,
          likes: 5,
          comments: 2,
        },
      ],
    },
    {
      id: "demo-community-creators-hub",
      conversationType: "group",
      groupName: "Creators Hub",
      participantName: "Creators Hub",
      participantId: "demo-creators",
      lastMessage: "Weekly prompt: share one thing you shipped.",
      lastMessageTime: now - 7200000,
      members: ["nicole", "amina", "demo-mod"],
      createdBy: "demo-mod",
      description: "Writers, designers, and video creators — feedback and collaboration.",
      privacy: "public",
      category: "Arts",
      region: "Global",
      tags: ["Creators", "Design", "Content"],
      rules: ["Constructive feedback only", "Credit original work"],
      welcomeMessage: "Glad you are here — pin your portfolio link in the intro thread.",
      kind: "community",
      communityId: "demo-community-creators-hub",
      boardPosts: [
        {
          id: "seed-creators-1",
          communityId: "demo-community-creators-hub",
          authorId: "demo-mod",
          authorName: "Mod",
          body: "Weekly prompt: share one thing you shipped.",
          kind: "text",
          createdAt: now - 8000000,
          likes: 8,
          comments: 3,
          pinned: true,
        },
      ],
    },
    {
      id: "demo-community-wellness",
      conversationType: "group",
      groupName: "Wellness Circle",
      participantName: "Wellness Circle",
      participantId: "demo-wellness",
      lastMessage: "Sunday stretch session details inside.",
      lastMessageTime: now - 86400000,
      members: ["zainab", "jessica", "demo-mod"],
      createdBy: "demo-mod",
      description: "Fitness, mindfulness, and sustainable habits.",
      privacy: "public",
      category: "Wellness",
      region: "Global",
      tags: ["Fitness", "Mindfulness"],
      rules: ["No medical claims", "Encourage, do not shame"],
      welcomeMessage: "Take what helps, leave what does not — welcome.",
      kind: "community",
      communityId: "demo-community-wellness",
    },
    {
      id: "demo-community-founders",
      conversationType: "group",
      groupName: "Founders & Operators",
      participantName: "Founders & Operators",
      participantId: "demo-founders",
      lastMessage: "AMA with an early-stage operator this Friday.",
      lastMessageTime: now - 5400000,
      members: ["david", "emma", "demo-mod"],
      createdBy: "demo-mod",
      description: "Early-stage founders and operators — honest ops talk.",
      privacy: "public",
      category: "Business",
      region: "Global",
      tags: ["Startups", "Business"],
      rules: ["No unsolicited pitching in intros", "Share learnings"],
      welcomeMessage: "Tell us what you are building in one sentence.",
      kind: "community",
      communityId: "demo-community-founders",
    },
    {
      id: "demo-community-accra-creatives",
      conversationType: "group",
      groupName: "Accra Creatives",
      participantName: "Accra Creatives",
      participantId: "demo-accra",
      lastMessage: "Studio open hours this Saturday in Osu.",
      lastMessageTime: now - 10800000,
      members: ["amina", "nicole", "demo-mod", "sarah"],
      createdBy: "demo-mod",
      unreadCount: 1,
      boardUnread: 2,
      chatUnread: 1,
      description: "Designers, photographers and makers in Greater Accra.",
      privacy: "public",
      category: "Arts",
      region: "Accra, Ghana",
      tags: ["Accra", "Design", "Local"],
      rules: ["Support local makers", "No spam DMs in chat"],
      welcomeMessage: "Welcome — share what you create and where you are based.",
      kind: "community",
      communityId: "demo-community-accra-creatives",
    },
  ]
}

function normalizeRules(rules: string[] | string | undefined): string[] {
  if (!rules) return []
  if (Array.isArray(rules)) return rules
  return rules.split("\n").map((r) => r.trim()).filter(Boolean)
}

function isCommunityConv(c: {
  conversationType?: string
  kind?: string
  communityId?: string
  groupName?: string
  participantName?: string
}): boolean {
  if (c.conversationType !== "group") return false
  // A display name is not proof that a group conversation is a Community.
  // Require an explicit domain marker to avoid leaking ordinary group chats
  // into the Communities directory.
  return c.kind === "community" || Boolean(c.communityId)
}

export function CommunitiesScreen() {
  const regional = useRegionalContext()
  const msg = useCallback((key: Parameters<typeof getProductMessage>[0]) => getProductMessage(key, regional.locale), [regional.locale])
  const workflow = useCallback((key: Parameters<typeof getWorkflowMessage>[0]) => getWorkflowMessage(key, regional.locale), [regional.locale])
  const ctx = useGHCMessaging() as any as any as any
  const {
    conversations: conversationsRaw,
    profile,
    addToast,
    createGroup,
    joinCommunity,
    leaveCommunity,
    createBoardPost,
    replyToBoardPost,
    reactToBoardPost,
    createCommunityAnnouncement,
    createCommunityEvent,
    rsvpCommunityEvent,
    pinBoardPost,
    unpinBoardPost,
    hideBoardPost,
    unhideBoardPost,
    transitionCommunityLifecycle,
    reportCommunityContent,
    setTab,
    candidates,
    approveCommunityJoinRequest,
    declineCommunityJoinRequest,
    inviteCommunityMember,
    muteConversation,
    unmuteConversation,
  } = ctx

  const conversations = useMemo(
    () => (Array.isArray(conversationsRaw) ? conversationsRaw : []),
    [conversationsRaw],
  )
  const [communityIdentityId, setCommunityIdentityId] = useState(() => IdentityService.getCurrentUserId() || "anonymous")
  const [communityCacheOwnerId, setCommunityCacheOwnerId] = useState(() => IdentityService.getCurrentUserId() || "anonymous")
  const activeCommunityIdentityRef = useRef(communityIdentityId)
  const [directory, setDirectory] = useState<DirectoryTab>("my")
  const [directoryOffset, setDirectoryOffset] = useState(0)
  const changeDirectory = useCallback((value: DirectoryTab) => { setDirectoryOffset(0); setDirectory(value) }, [])
  const filterPrefs = useAccountFilterState("communities", communityIdentityId, DEFAULT_COMMUNITY_FILTERS, validateCommunityFilters)
  const { searchQuery, sortBy, privacyFilter, categoryFilter, communityAttentionFilter } = filterPrefs.value
  const setSearchQuery = useCallback((value: string) => { setDirectoryOffset(0); filterPrefs.update("searchQuery", value) }, [filterPrefs])
  const setSortBy = useCallback((value: CommunityFilterPrefs["sortBy"]) => filterPrefs.update("sortBy", value), [filterPrefs])
  const setPrivacyFilter = useCallback((value: CommunityFilterPrefs["privacyFilter"]) => filterPrefs.update("privacyFilter", value), [filterPrefs])
  const setCategoryFilter = useCallback((value: string) => { setDirectoryOffset(0); filterPrefs.update("categoryFilter", value) }, [filterPrefs])
  const setCommunityAttentionFilter = useCallback((value: CommunityAttentionFilter) => filterPrefs.update("communityAttentionFilter", value), [filterPrefs])
  const [showCreate, setShowCreate] = useState(false)
  const [createSubmitError, setCreateSubmitError] = useState<string | null>(null)
  const openCreateCommunity = useCallback(() => setShowCreate(true), [])
  useEffect(() => {
    const onCompose = () => openCreateCommunity()
    window.addEventListener("ghc:open-community-compose", onCompose)
    return () => window.removeEventListener("ghc:open-community-compose", onCompose)
  }, [openCreateCommunity])
  useEffect(() => {
    if (!showCreate) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowCreate(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [showCreate])
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null)
  /** Snapshot so hub opens immediately after create (before conversations state catches up) */
  const [createdSnapshot, setCreatedSnapshot] = useState<CommunityRow | null>(null)
  const [joinGate, setJoinGate] = useState<CommunityRow | null>(null)
  const [hubKey, setHubKey] = useState<number>(0)
  const [platformSnapshots, setPlatformSnapshots] = useState<Record<string, any>>({})
  const [platformLoading, setPlatformLoading] = useState(false)
  const [communityPollsById, setCommunityPollsById] = useState<Record<string, any[]>>({})
  const [communityPollsReady, setCommunityPollsReady] = useState<Record<string, boolean>>({})
  const [communityPollsUnavailable, setCommunityPollsUnavailable] = useState<Record<string, boolean>>({})
  const [joinPickerRow, setJoinPickerRow] = useState<CommunityRow | null>(null)
  const [joinBusy, setJoinBusy] = useState(false)
  const joinBusyRef = useRef(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  const [localJoined, setLocalJoined] = useState<string[]>(() => {
    if (typeof window === "undefined") return []
    try {
      // Local membership hints are isolated by account and remain non-authoritative.
      const identity = IdentityService.getCurrentUserId() || "anonymous"
      const sessionKey = communityAccountStorageKey("ghc.community.joinedIds.session", identity)
      const durableKey = communityAccountStorageKey("ghc.community.joinedIds", identity)
      const sessionRaw = sessionKey ? window.sessionStorage.getItem(sessionKey) : null
      const durableRaw = communityLocalCacheAllowed() && durableKey ? window.localStorage.getItem(durableKey) : null
      return Array.from(new Set([...parseCommunityJoinedIds(sessionRaw), ...parseCommunityJoinedIds(durableRaw)]))
    } catch {
      return []
    }
  })

  /** Server public directory from GET /api/communities — no fabricated rows */
  const [remoteDirectory, setRemoteDirectory] = useState<CommunityRow[]>([])
  const [durableInvitations, setDurableInvitations] = useState<CommunityRow[]>([])
  const [invitationsUnavailable, setInvitationsUnavailable] = useState(false)
  const [outgoingJoinRequests, setOutgoingJoinRequests] = useState<Array<{ communityId: string; communityName: string; description?: string; category?: string; requestedAt: number }>>([])
  const [outgoingRequestsLoading, setOutgoingRequestsLoading] = useState(false)
  const [outgoingRequestsUnavailable, setOutgoingRequestsUnavailable] = useState(false)
  const [cancellingRequestId, setCancellingRequestId] = useState<string | null>(null)
  const [directoryLoading, setDirectoryLoading] = useState(true)
  const [directoryDurable, setDirectoryDurable] = useState<boolean | null>(null)
  const [directoryError, setDirectoryError] = useState<string | null>(null)
  // Query key of the last successful first-page load. A failed refresh of the same query keeps that list
  // (marked possibly out of date) instead of wiping it; a different query never shows another query's rows.
  const directoryGoodKeyRef = useRef<string | null>(null)
  const [directoryServerFilterAvailable, setDirectoryServerFilterAvailable] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [directoryTick, setDirectoryTick] = useState(0)
  const [directoryHasMore, setDirectoryHasMore] = useState(false)
  const [directoryLoadingMore, setDirectoryLoadingMore] = useState(false)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const requestIdentity = communityIdentityId
    if (!requestIdentity || requestIdentity === "anonymous") {
      setDurableInvitations([])
      setInvitationsUnavailable(false)
      return
    }
    void fetch("/api/communities/invitations", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => ({ ok: response.ok, payload: await response.json().catch(() => null) }))
      .then(({ ok, payload }) => {
        if (cancelled || controller.signal.aborted || activeCommunityIdentityRef.current !== requestIdentity) return
        if (!ok || payload?.ok !== true || payload?.durable !== true || !Array.isArray(payload.invitations)) {
          throw new Error("COMMUNITY_INVITATIONS_UNAVAILABLE")
        }
        const viewerId = IdentityService.getCurrentUserId() || ""
        const rows: CommunityRow[] = payload.invitations.slice(0, 100).flatMap((invite: any) => {
          const id = typeof invite?.communityId === "string" ? invite.communityId.trim().slice(0, 180) : ""
          const invitationId = typeof invite?.id === "string" ? invite.id : ""
          if (!/^[a-zA-Z0-9_-]{1,180}$/.test(id) || !/^ginv_[a-f0-9]{32}$/i.test(invitationId)) return []
          const safeName = typeof invite.communityName === "string" ? invite.communityName.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) : ""
          const cover = typeof invite.coverImage === "string" && invite.coverImage.length <= 2048 && (invite.coverImage.startsWith("https://") || (invite.coverImage.startsWith("/") && !invite.coverImage.startsWith("//"))) ? invite.coverImage : undefined
          return [{
            id,
            conversationType: "group" as const,
            groupName: safeName || "Community",
            participantName: safeName || "Community",
            participantId: String(invite.createdBy || ""),
            lastMessage: "Community invitation",
            lastMessageTime: Number(invite.createdAt) || 0,
            members: [],
            createdBy: String(invite.createdBy || invite.invitedBy || ""),
            description: typeof (invite.description || invite.purpose) === "string" ? String(invite.description || invite.purpose).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 500) : "",
            privacy: String(invite.privacy || "invite-only"),
            category: String(invite.category || "general"),
            groupPhoto: cover,
            kind: "community",
            communityId: id,
            invitedMembers: viewerId ? [viewerId] : [],
            invitationId,
            invitationCreatedAt: Number(invite.createdAt) || 0,
            memberCount: Number(invite.memberCount) || 0,
          }]
        })
        setDurableInvitations(rows)
        setInvitationsUnavailable(false)
      })
      .catch(() => {
        if (cancelled || controller.signal.aborted || activeCommunityIdentityRef.current !== requestIdentity) return
        setInvitationsUnavailable(true)
      })
    return () => { cancelled = true; controller.abort() }
  }, [communityIdentityId, directoryTick])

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

  const reloadDirectory = useCallback(() => {
    setDirectoryTick((n) => n + 1)
  }, [])

  useSectionRefresh("communities", () => {
    reloadDirectory()
  }, { minIntervalMs: 15_000 })

  const directoryRequestRef = useRef(0)
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const requestId = ++directoryRequestRef.current
    if (directoryOffset === 0) { setDirectoryLoading(true); setDirectoryLoadingMore(false); setDirectoryHasMore(false) }
    else setDirectoryLoadingMore(true)
    setDirectoryError(null)
    const hardTimeout = typeof window !== "undefined" ? window.setTimeout(() => {
      if (!cancelled) {
        controller.abort()
        if (directoryOffset === 0) setDirectoryLoading(false)
        else setDirectoryLoadingMore(false)
        setDirectoryError((prev) => prev || "Directory is taking longer than expected. Pull to retry.")
      }
    }, 15_000) : null
    const filterActive = Boolean(searchQuery.trim() || (directory === "discover" && categoryFilter !== "all") || directoryOffset > 0)
    const debounce = window.setTimeout(() => {
      void import("@/lib/social/client")
      .then(async ({ socialListCommunities }) => {
        const filtered = await socialListCommunities({ limit: 100, offset: directoryOffset, q: searchQuery.trim() || undefined, category: directory === "discover" && categoryFilter !== "all" ? categoryFilter : undefined, signal: controller.signal })
        if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError")
        if (!filterActive || filtered.ok) return { ...filtered, serverFiltered: true }
        // Older deployments without the Phase 10.2 RPC retain a bounded fallback; the UI discloses this.
        const fallback = await socialListCommunities({ limit: 100, signal: controller.signal })
        return { ...fallback, serverFiltered: false }
      })
      .then((res) => {
        if (cancelled || controller.signal.aborted || requestId !== directoryRequestRef.current || activeCommunityIdentityRef.current !== communityIdentityId) return
        if (!res.ok) throw new Error("Community directory unavailable")
        setDirectoryServerFilterAvailable(res.serverFiltered)
        const rows: CommunityRow[] = []
        for (const raw of res.communities || []) {
          if (!raw || typeof raw !== "object") continue
          const r = raw as Record<string, unknown>
          const id = String(r.id || "").trim().slice(0, 180)
          const name = typeof r.name === "string" ? r.name.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) : ""
          if (!/^[a-zA-Z0-9_-]{1,180}$/.test(id) || !name) continue
          if (rows.some((existing) => existing.id === id)) continue
          const createdBy = String(r.createdBy || r.created_by || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 180)
          const rawCover = String(r.coverImage || r.cover_image || r.photo || "").trim()
          const cover = rawCover.length <= 2048 && !/[\\\u0000-\u001f\u007f\s]/.test(rawCover) && (rawCover.startsWith("https://") || (rawCover.startsWith("/") && !rawCover.startsWith("//"))) ? rawCover : ""
          const rawMemberCount = Number(r.memberCount ?? r.member_count ?? 0)
          const memberCount = Number.isFinite(rawMemberCount) ? Math.max(0, Math.min(100_000_000, Math.floor(rawMemberCount))) : 0
          const viewerIsMember = r.viewerIsMember === true || r.viewer_is_member === true
          const viewerRole = String(r.viewerRole || r.viewer_role || (viewerIsMember ? "member" : "")).trim()
          let membersFromRemote = Array.isArray(r.members)
            ? Array.from(new Set((r.members as unknown[]).filter((value): value is string => typeof value === "string").map((value) => value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 180)).filter(Boolean))).slice(0, 100)
            : createdBy
              ? [createdBy]
              : []
          const rawGroupRoles = r.groupRoles && typeof r.groupRoles === "object" && !Array.isArray(r.groupRoles)
            ? r.groupRoles as Record<string, unknown>
            : {}
          const groupRoles: Record<string, string> = Object.fromEntries(Object.entries(rawGroupRoles).slice(0, 100).flatMap(([key, value]) => {
            const safeKey = key.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 180)
            const safeRole = typeof value === "string" && ["owner", "admin", "moderator", "member"].includes(value.toLowerCase()) ? value.toLowerCase() : ""
            return safeKey && safeRole ? [[safeKey, safeRole]] : []
          }))
          // Phase 3: trust server viewerIsMember enrichment for My tab.
          const meHint = IdentityService.getCurrentUserId() || ""
          if (viewerIsMember && meHint) {
            if (!membersFromRemote.includes(meHint)) membersFromRemote = [...membersFromRemote, meHint]
            if (!groupRoles[meHint]) groupRoles[meHint] = viewerRole || "member"
          }
          const resolvedCount = Math.max(memberCount, membersFromRemote.length, viewerIsMember ? 1 : 0)
          rows.push({
            id,
            conversationType: "group",
            groupName: name,
            participantName: name,
            participantId: createdBy,
            participantPhoto: cover || undefined,
            groupPhoto: cover || undefined,
            photo: cover || undefined,
            lastMessage: String(r.purpose || r.description || "").slice(0, 120),
            lastMessageTime:
              typeof r.createdAt === "number"
                ? r.createdAt
                : typeof r.created_at === "number"
                  ? r.created_at
                  : Date.parse(String(r.createdAt || r.created_at || "")) || 0,
            members: membersFromRemote,
            memberCount: resolvedCount || undefined,
            groupRoles: Object.keys(groupRoles).length ? groupRoles : undefined,
            createdBy,
            description: r.description != null ? String(r.description) : undefined,
            privacy: r.privacy != null ? String(r.privacy) : "public",
            category: typeof r.category === "string" ? r.category.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 40) : undefined,
            tags: Array.isArray(r.tags) ? Array.from(new Set(r.tags.filter((value): value is string => typeof value === "string").map((value) => value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 64)).filter(Boolean))).slice(0, 20) : undefined,
            rules: Array.isArray(r.rules) ? r.rules.filter((value): value is string => typeof value === "string").map((value) => value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 300)).filter(Boolean).slice(0, 20) : r.rules != null ? String(r.rules).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 2000) : undefined,
            welcomeMessage: typeof (r.welcomeMessage ?? r.welcome_message) === "string" ? String(r.welcomeMessage ?? r.welcome_message).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 500) : undefined,
            kind: "community",
            communityId: id,
          })
        }
        setDirectoryHasMore(res.serverFiltered && Boolean(res.pagination?.hasMore))
        if (directoryOffset === 0) directoryGoodKeyRef.current = `${communityIdentityId}|${directory}|${categoryFilter}|${searchQuery.trim()}`
        setRemoteDirectory((current) => {
          if (directoryOffset === 0) return rows
          const byId = new Map(current.map((community) => [community.id, community]))
          for (const community of rows) byId.set(community.id, community)
          return Array.from(byId.values())
        })
        setDirectoryDurable(Boolean(res.durable))
        setDirectoryLoading(false)
        setDirectoryLoadingMore(false)
        if (hardTimeout != null) window.clearTimeout(hardTimeout)
        // Seed session membership markers so My (n) matches the list.
        try {
          const me = IdentityService.getCurrentUserId() || ""
          if (me) {
            const owned = rows
              .filter((c) => {
                if (c.createdBy && (c.createdBy === me || isSameIdentity(c.createdBy))) return true
                if (Array.isArray(c.members) && idListIncludes(c.members, me)) return true
                if (c.groupRoles && (c.groupRoles[me] || Object.keys(c.groupRoles).some((k) => isSameIdentity(k)))) return true
                return false
              })
              .map((c) => c.id)
            if (owned.length) {
              setLocalJoined((prev) => Array.from(new Set([...(prev || []), ...owned])))
            }
          }
        } catch {
          /* identity unavailable */
        }
      })
      .catch(() => {
        if (!cancelled && !controller.signal.aborted && requestId === directoryRequestRef.current && activeCommunityIdentityRef.current === communityIdentityId) {
          const keepKnownList = directoryOffset === 0 && directoryGoodKeyRef.current === `${communityIdentityId}|${directory}|${categoryFilter}|${searchQuery.trim()}`
          if (directoryOffset === 0 && !keepKnownList) { setRemoteDirectory([]); directoryGoodKeyRef.current = null }
          if (!keepKnownList) setDirectoryDurable(false)
          setDirectoryError(directoryOffset > 0 ? "Could not load more communities. Try again." : keepKnownList ? "Could not refresh the directory. The list below may be out of date." : "Could not load the community directory")
          setDirectoryLoading(false)
          setDirectoryLoadingMore(false)
          setDirectoryHasMore(false)
        }
      })
    }, 250)
    return () => {
      cancelled = true
      controller.abort()
      window.clearTimeout(debounce)
      if (hardTimeout != null) window.clearTimeout(hardTimeout)
    }
  }, [directoryTick, directory, searchQuery, categoryFilter, directoryOffset, communityIdentityId])

  useEffect(() => {
    // A queued state update from the previous account must never be written under
    // the next account's key during an identity transition.
    if (activeCommunityIdentityRef.current !== communityIdentityId || communityCacheOwnerId !== communityIdentityId) return
    const sessionKey = communityAccountStorageKey("ghc.community.joinedIds.session", communityIdentityId)
    const durableKey = communityAccountStorageKey("ghc.community.joinedIds", communityIdentityId)
    try {
      if (sessionKey) window.sessionStorage.setItem(sessionKey, JSON.stringify(localJoined))
    } catch {
      /* storage is an optional UI cache */
    }
    if (!communityLocalCacheAllowed() || !durableKey) return
    try {
      window.localStorage.setItem(durableKey, JSON.stringify(localJoined))
    } catch {
      /* storage is an optional UI cache */
    }
  }, [localJoined, communityIdentityId, communityCacheOwnerId])

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = String((e as CustomEvent).detail?.groupId || (e as CustomEvent).detail?.id || "").trim()
      if (!id) return
      setSelectedCommunityId(id)
      setDirectory("my")
    }
    window.addEventListener("ghc:open-community", onOpen as EventListener)
    return () => window.removeEventListener("ghc:open-community", onOpen as EventListener)
  }, [])


  useEffect(() => {
    if (directory !== "discover") return
    const controller = new AbortController()
    const identity = communityIdentityId
    setOutgoingRequestsLoading(true)
    setOutgoingRequestsUnavailable(false)
    void fetch("/api/communities/requests", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => ({ response, payload: await response.json().catch(() => ({})) }))
      .then(({ response, payload }) => {
        if (controller.signal.aborted || activeCommunityIdentityRef.current !== identity) return
        if (!response.ok || payload?.durable !== true) {
          setOutgoingRequestsUnavailable(true)
          return
        }
        const rows = Array.isArray(payload.requests) ? payload.requests : []
        setOutgoingJoinRequests(rows.filter((row: any) => row && typeof row.communityId === "string").map((row: any) => ({
          communityId: String(row.communityId), communityName: String(row.communityName || "Community"),
          description: typeof row.description === "string" ? row.description : undefined,
          category: typeof row.category === "string" ? row.category : undefined,
          requestedAt: Math.max(0, Number(row.requestedAt) || 0),
        })))
      })
      .catch(() => { if (!controller.signal.aborted) setOutgoingRequestsUnavailable(true) })
      .finally(() => { if (!controller.signal.aborted) setOutgoingRequestsLoading(false) })
    return () => controller.abort()
  }, [directory, communityIdentityId, directoryTick])

  const cancelOutgoingJoinRequest = useCallback(async (communityId: string) => {
    if (cancellingRequestId) return
    setCancellingRequestId(communityId)
    try {
      const response = await fetch("/api/communities/requests", {
        method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ communityId }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || payload?.durable !== true) {
        addToast(payload?.error === "NO_PENDING_REQUEST" ? "This request is no longer pending" : "Could not cancel the request. Refresh and try again.", "error")
        return
      }
      setOutgoingJoinRequests((rows) => rows.filter((row) => row.communityId !== communityId))
      addToast("Join request cancelled", "success")
    } catch {
      addToast("Could not reach the community server", "error")
    } finally { setCancellingRequestId(null) }
  }, [addToast, cancellingRequestId])

  useEffect(() => {
    if (!selectedCommunityId) return
    const controller = new AbortController()
    const requestIdentity = communityIdentityId
    setPlatformLoading(true)
    void fetch(`/api/communities/${encodeURIComponent(selectedCommunityId)}/platform`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (r) => ({ ok: r.ok, payload: await r.json().catch(() => ({})) }))
      .then(({ ok, payload }) => {
        if (controller.signal.aborted || activeCommunityIdentityRef.current !== requestIdentity) return
        if (ok && payload?.durable === true && payload?.community) {
          setPlatformSnapshots((prev) => {
            const entries = Object.entries(prev).filter(([key]) => key !== selectedCommunityId).slice(-29)
            return Object.fromEntries([...entries, [selectedCommunityId, { ...payload.community, cancelledEvents: prev[selectedCommunityId]?.cancelledEvents || [] }]])
          })
        }
      })
      .catch(() => {})
    void fetch(`/api/communities/${encodeURIComponent(selectedCommunityId)}/platform?view=moderation`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (r) => ({ ok: r.ok, payload: await r.json().catch(() => ({})) }))
      .then(({ ok, payload }) => {
        if (controller.signal.aborted || activeCommunityIdentityRef.current !== requestIdentity) return
        if (ok && payload?.durable === true && Array.isArray(payload?.moderation?.cancelledEvents)) {
          setPlatformSnapshots((prev) => ({ ...prev, [selectedCommunityId]: { ...(prev[selectedCommunityId] || {}), cancelledEvents: payload.moderation.cancelledEvents } }))
        }
      }).catch(() => {})
      .finally(() => { if (!controller.signal.aborted && activeCommunityIdentityRef.current === requestIdentity) setPlatformLoading(false) })
    return () => controller.abort()
  }, [selectedCommunityId, hubKey, communityIdentityId])
  useEffect(() => {
    const onRefresh = (e: Event) => {
      const id = String((e as CustomEvent).detail?.communityId || "").trim()
      const detail = (e as CustomEvent<{ communityId?: string; skipHubRemount?: boolean }>).detail
      if (id && id !== selectedCommunityId) return
      if (!detail?.skipHubRemount) setHubKey((k) => k + 1)
      setDirectoryLoading(true)
      setDirectoryTick((n) => n + 1)
      // The directory loader is intentionally mounted once; this event only
      // forces the selected hub to re-read its durable parent snapshot.
      window.setTimeout(() => setDirectoryLoading(false), 150)
    }
    window.addEventListener("ghc:community-refresh", onRefresh as EventListener)
    return () => window.removeEventListener("ghc:community-refresh", onRefresh as EventListener)
  }, [selectedCommunityId])
  const [localBoard, setLocalBoard] = useState<
    Record<string, NonNullable<CommunityRow["boardPosts"]>>
  >(() => {
    if (typeof window === "undefined") return {}
    if (!communityLocalCacheAllowed()) return {}
    try {
      const key = communityAccountStorageKey("ghc.community.boardPosts", IdentityService.getCurrentUserId())
      const raw = key ? window.localStorage.getItem(key) : null
      return parseCommunityBoardCache<NonNullable<CommunityRow["boardPosts"]>[number]>(raw)
    } catch {
      return {}
    }
  })

  useEffect(() => {
    if (activeCommunityIdentityRef.current !== communityIdentityId || communityCacheOwnerId !== communityIdentityId || !communityLocalCacheAllowed()) return
    const key = communityAccountStorageKey("ghc.community.boardPosts", communityIdentityId)
    if (!key) return
    try {
      window.localStorage.setItem(key, JSON.stringify(localBoard))
    } catch {
      /* quota; local cache is optional and non-authoritative */
    }
  }, [localBoard, communityIdentityId, communityCacheOwnerId])

  useEffect(() => IdentityService.subscribe((identity) => {
    const nextIdentity = identity.userId || "anonymous"
    if (nextIdentity === activeCommunityIdentityRef.current) return
    // Fence old-account writes before clearing any account-owned UI state.
    activeCommunityIdentityRef.current = nextIdentity
    // Keep persistence disabled until both cache snapshots belong to the new account.
    setCommunityCacheOwnerId("")
    const sessionKey = communityAccountStorageKey("ghc.community.joinedIds.session", nextIdentity)
    const durableKey = communityAccountStorageKey("ghc.community.joinedIds", nextIdentity)
    const boardKey = communityAccountStorageKey("ghc.community.boardPosts", nextIdentity)
    let nextJoined: string[] = []
    let nextBoard: Record<string, NonNullable<CommunityRow["boardPosts"]>> = {}
    try {
      nextJoined = parseCommunityJoinedIds(sessionKey ? window.sessionStorage.getItem(sessionKey) : null)
      if (communityLocalCacheAllowed()) {
        nextJoined = Array.from(new Set([...nextJoined, ...parseCommunityJoinedIds(durableKey ? window.localStorage.getItem(durableKey) : null)]))
        nextBoard = parseCommunityBoardCache<NonNullable<CommunityRow["boardPosts"]>[number]>(boardKey ? window.localStorage.getItem(boardKey) : null)
      }
    } catch {
      /* unavailable storage means empty local hints */
    }
    setLocalJoined(nextJoined)
    setLocalBoard(nextBoard)
    setCommunityIdentityId(nextIdentity)
    setCommunityCacheOwnerId(nextIdentity)
    setSelectedCommunityId(null)
    setCreatedSnapshot(null)
    setJoinGate(null)
    setJoinPickerRow(null)
    setPlatformSnapshots({})
    setPlatformLoading(false)
    setRemoteDirectory([])
    directoryGoodKeyRef.current = null
    setDurableInvitations([])
    setInvitationsUnavailable(false)
    setOutgoingJoinRequests([])
    setOutgoingRequestsUnavailable(false)
    setDirectoryOffset(0)
    setDirectoryLoading(true)
    setDirectoryTick((value) => value + 1)
  }), [])

  const { compact: headerCompact, hidden: headerHidden, onScroll: onHeaderScroll } =
    useScrollHeader({ threshold: 48 })

  useEffect(() => {
    return onCloseTransientUI((detail: any) => {
      setShowCreate(false)
      setJoinGate(null)
      if (detail?.tab && detail.tab !== "communities") {
        setSelectedCommunityId(null)
      }
    })
  }, [])

  const seeds = useMemo(() => (isDemoDataAllowed() ? buildSeedCommunities() : []), [])

  const fromState = useMemo(() => {
    const seen = new Set<string>()
    const rows: CommunityRow[] = []
    for (const c of conversations) {
      if (!isCommunityConv(c as any) || seen.has(c.id)) continue
      seen.add(c.id)
      rows.push(c as unknown as CommunityRow)
    }
    return rows
  }, [conversations])

  const communityGroups = useMemo(() => {
    const persisted = loadPersistedCommunities()
    const map = new Map<string, CommunityRow>()
    // Remote directory first; local/state rows override with richer membership data
    for (const c of remoteDirectory) map.set(c.id, c)
    for (const c of seeds) map.set(c.id, c as CommunityRow)
    for (const c of persisted) {
      if (isCommunityConversationRow(c as any)) map.set(c.id, c as unknown as CommunityRow)
    }
    for (const c of fromState) map.set(c.id, c)
    // Server-authoritative invitations are included only after the inbox RPC succeeds.
    for (const c of durableInvitations) map.set(c.id, c)
    return Array.from(map.values())
  }, [fromState, seeds, remoteDirectory, durableInvitations])

  const isJoined = useCallback(
    (c: CommunityRow) => {
      const me = IdentityService.getCurrentUserId() || "current-user"
      // Domain-first; Class D localJoined only when communityLocalCacheAllowed()
      return isCommunityMemberWithOptionalCache(c as any, me, localJoined)
    },
    [localJoined]
  )

  const myCommunities = useMemo(
    () => communityGroups.filter((c) => isJoined(c)),
    [communityGroups, isJoined]
  )

  // Invitation state comes from the authenticated, durable community invitation RPC.
  // Notifications and client conversation caches are never treated as invitation authority.
  const invitationCommunities = useMemo(
    () => durableInvitations.filter((c) => Boolean(c.invitationId)),
    [durableInvitations]
  )

  const discoverCommunities = useMemo(
    () => communityGroups.filter((c) => {
      const state = resolveMembershipState(c, IdentityService.getCurrentUserId() || "")
      return state === "discoverable" || state === "pending"
    }),
    [communityGroups]
  )

  // Management is derived only from the canonical membership role/creator identity.
  // Client-side hints never grant permissions; every management action is re-authorized by its API.
  const managedCommunities = useMemo(() => communityGroups.filter((community) => {
    const roleEntry = Object.entries(community.groupRoles || {}).find(([memberId]) => isSameIdentity(memberId))
    const role = String(roleEntry?.[1] || "").toLowerCase()
    const isCreator = Boolean(community.createdBy && isSameIdentity(community.createdBy))
    return isCreator || ["owner", "admin", "moderator"].includes(role)
  }), [communityGroups])

  const categories = useMemo(() => {
    const set = new Set<string>()
    communityGroups.forEach((c) => {
      if (c.category) set.add(c.category)
    })
    return ["all", ...Array.from(set).sort()]
  }, [communityGroups])

  const visibleGroups = useMemo(() => {
    const pool = directory === "discover"
      ? discoverCommunities
      : directory === "managed"
        ? managedCommunities
        : directory === "invitations"
          ? invitationCommunities
          : myCommunities
    const q = searchQuery.trim().toLowerCase()
    // Phase 1 honesty: "My" lists membership truth — do not hide joined spaces behind
    // Discover-oriented privacy/category chips. Search still applies so users can find
    // among many memberships. Discover keeps full filters.
    return pool
      .filter((c) => {
        if (directory === "discover") {
          if (categoryFilter !== "all" && (c.category || "") !== categoryFilter) return false
          if (!matchesPrivacyFilter(c.privacy, privacyFilter)) return false
        } else if ((directory === "my" || directory === "managed") && communityAttentionFilter !== "all") {
          if (communityAttentionFilter === "board" && Number(c.boardUnread || 0) <= 0) return false
          if (communityAttentionFilter === "chat" && Number(c.chatUnread || c.unreadCount || 0) <= 0) return false
          if (communityAttentionFilter === "requests") {
            const matchedRole = Object.entries(c.groupRoles || {}).find(([memberId]) => isSameIdentity(memberId))?.[1]
            const role = String(matchedRole || (c.createdBy && isSameIdentity(c.createdBy) ? "owner" : "member"))
            if (!(["owner", "admin", "moderator"].includes(role)) || !(c.pendingJoinRequests?.length)) return false
          }
        }
        if (!q) return true
        return matchesFilterQuery(q, c.groupName, c.participantName, c.description, c.region, ...(c.tags || []), c.category, c.privacy)
      })
      .sort((a, b) => {
        if (sortBy === "name")
          return (a.groupName || a.participantName).localeCompare(b.groupName || b.participantName)
        if (sortBy === "active") return communityMemberCount(b) - communityMemberCount(a) || (b.lastMessageTime || 0) - (a.lastMessageTime || 0)
        if (sortBy === "unread") {
          const aUnread = communityUnreadCount(a)
          const bUnread = communityUnreadCount(b)
          return bUnread - aUnread || (b.lastMessageTime || 0) - (a.lastMessageTime || 0)
        }
        return (b.lastMessageTime || 0) - (a.lastMessageTime || 0)
      })
  }, [directory, myCommunities, managedCommunities, invitationCommunities, discoverCommunities, searchQuery, categoryFilter, privacyFilter, sortBy, communityAttentionFilter])

  const communityPulse = useMemo(() => {
    const boardUnread = myCommunities.reduce((sum, c) => sum + communityUnreadCount({ boardUnread: c.boardUnread }), 0)
    const chatUnread = myCommunities.reduce((sum, c) => sum + communityUnreadCount({ chatUnread: c.chatUnread, unreadCount: c.unreadCount }), 0)
    const requestsToReview = myCommunities.reduce((sum, c) => {
      const matchedRole = Object.entries(c.groupRoles || {}).find(([memberId]) => isSameIdentity(memberId))?.[1]
      const role = matchedRole || (c.createdBy && isSameIdentity(c.createdBy) ? "owner" : "member")
      return role === "owner" || role === "admin" || role === "moderator"
        ? sum + Number(c.pendingJoinRequests?.length || 0)
        : sum
    }, 0)
    return { boardUnread, chatUnread, requestsToReview, total: boardUnread + chatUnread + requestsToReview }
  }, [myCommunities])

  const selected = selectedCommunityId
    ? (() => {
        const base = communityGroups.find((c) => c.id === selectedCommunityId) ||
          (createdSnapshot && createdSnapshot.id === selectedCommunityId ? createdSnapshot : null)
        const snapshot = platformSnapshots[selectedCommunityId]
        if (!base || !snapshot) return base
        return {
          ...base,
          groupName: snapshot.name || base.groupName,
          participantName: snapshot.name || base.participantName,
          description: snapshot.description ?? base.description,
          privacy: snapshot.privacy ?? base.privacy,
          category: snapshot.category ?? base.category,
          members: Array.isArray(snapshot.members) ? snapshot.members : base.members,
          createdBy: snapshot.createdBy || base.createdBy,
          groupRoles: snapshot.role ? { ...(base.groupRoles || {}), [IdentityService.getCurrentUserId() || "current-user"]: snapshot.role } : base.groupRoles,
          pendingJoinRequests: Array.isArray(snapshot.pendingJoinRequests) ? snapshot.pendingJoinRequests : base.pendingJoinRequests,
          announcements: Array.isArray(snapshot.announcements) ? snapshot.announcements : base.announcements,
          events: Array.isArray(snapshot.events) ? snapshot.events : base.events,
          resources: Array.isArray(snapshot.resources) ? snapshot.resources : (base as any).resources,
          cancelledEvents: Array.isArray(snapshot.cancelledEvents) ? snapshot.cancelledEvents : [],
        } as CommunityRow
      })()
    : null

  const loadCommunityPolls = useCallback(async (communityId: string, signal?: AbortSignal) => {
    const requestIdentity = communityIdentityId
    const cacheKey = `${requestIdentity}:${communityId}`
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(communityId)}/polls`, { credentials: "include", cache: "no-store", signal })
      const payload = await response.json().catch(() => null)
      if (signal?.aborted || activeCommunityIdentityRef.current !== requestIdentity || communityIdentityId !== requestIdentity) return false
      if (!response.ok || payload?.durable !== true || !Array.isArray(payload.polls)) {
        // Keep the last confirmed poll snapshot; an outage is not an empty poll list.
        setCommunityPollsUnavailable((current) => ({ ...current, [cacheKey]: true }))
        setCommunityPollsReady((current) => ({ ...current, [cacheKey]: true }))
        return false
      }
      const safePolls = payload.polls.filter((poll: any) => poll && typeof poll === "object" && typeof poll.id === "string" && poll.id.length <= 180).slice(0, 30)
      setCommunityPollsById((current) => {
        const entries = Object.entries(current).filter(([key]) => key !== cacheKey).slice(-29)
        return Object.fromEntries([...entries, [cacheKey, safePolls]])
      })
      setCommunityPollsUnavailable((current) => ({ ...current, [cacheKey]: false }))
      setCommunityPollsReady((current) => ({ ...current, [cacheKey]: true }))
      return true
    } catch {
      if (!signal?.aborted && activeCommunityIdentityRef.current === requestIdentity && communityIdentityId === requestIdentity) {
        setCommunityPollsUnavailable((current) => ({ ...current, [cacheKey]: true }))
        setCommunityPollsReady((current) => ({ ...current, [cacheKey]: true }))
      }
      return false
    }
  }, [communityIdentityId])

  const selectedPollCommunityId = selected?.id || ""
  const selectedPollCommunityJoined = selected ? isJoined(selected) : false
  const selectedPollCacheKey = selectedPollCommunityId ? `${communityIdentityId}:${selectedPollCommunityId}` : ""

  useEffect(() => {
    setCommunityPollsById({})
    setCommunityPollsReady({})
    setCommunityPollsUnavailable({})
  }, [communityIdentityId])

  useEffect(() => {
    if (!selectedPollCommunityId || !selectedPollCommunityJoined) return
    const controller = new AbortController()
    const cacheKey = `${communityIdentityId}:${selectedPollCommunityId}`
    setCommunityPollsReady((current) => ({ ...current, [cacheKey]: false }))
    setCommunityPollsUnavailable((current) => ({ ...current, [cacheKey]: false }))
    void loadCommunityPolls(selectedPollCommunityId, controller.signal)
    return () => controller.abort()
  }, [selectedPollCommunityId, selectedPollCommunityJoined, communityIdentityId, loadCommunityPolls])

  const publishCommunityPoll = useCallback(async (communityId: string, input: { question: string; options: string[]; closesAt: number }) => {
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(communityId)}/polls`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(input),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.durable !== true || !payload?.poll) {
        addToast(payload?.error || "Poll could not be published", "error")
        return false
      }
      await loadCommunityPolls(communityId)
      addToast("Poll published", "success")
      return true
    } catch {
      addToast("Poll could not be published. Check your connection and retry.", "error")
      return false
    }
  }, [addToast, loadCommunityPolls])

  const voteCommunityPoll = useCallback(async (communityId: string, pollId: string, optionId: string) => {
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(communityId)}/polls`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ action: "vote", pollId, optionId }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.durable !== true) {
        addToast(payload?.error === "ALREADY_VOTED" ? "You have already voted" : payload?.error === "POLL_CLOSED" ? "This poll is closed" : "Vote could not be saved", "error")
        return false
      }
      await loadCommunityPolls(communityId)
      return true
    } catch {
      addToast("Vote could not be saved. Check your connection and retry.", "error")
      return false
    }
  }, [addToast, loadCommunityPolls])

  /** Open join-reason picker; membership only after authoritative join succeeds */
  const beginJoin = (row: CommunityRow) => {
    const me = IdentityService.getCurrentUserId()
    const state = resolveMembershipState(row, me)
    const action = primaryMembershipAction(state)
    if (action === "pending") {
      addToast("Your request is already pending", "info")
      return
    }
    if (action === "open") {
      setSelectedCommunityId(row.id)
      return
    }
    if (action === "none") {
      addToast("This community is not available", "error")
      return
    }
    setJoinError(null)
    setJoinPickerRow(row)
  }

  const ensureInStateAndJoin = async (
    row: CommunityRow,
    reasons: CommunityJoinReasonId[] = []
  ) => {
    if (!joinCommunity) {
      addToast("Joining is temporarily unavailable", "error")
      return false
    }
    if (joinBusyRef.current) return false
    joinBusyRef.current = true
    setJoinBusy(true)
    setJoinError(null)
    try {
      const me = IdentityService.getCurrentUserId()
      if (reasons.length) {
        try {
          saveLocalJoinReasons(me, row.id, reasons)
        } catch {
          /* non-authoritative */
        }
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        addToast("You are offline — join when reconnected", "info")
        return false
      }
      const ok = await joinCommunity(row.id)
      if (ok) {
        const requestOnly = normalizeCommunityPrivacy(row.privacy) !== "public"
        setHubKey((k) => k + 1)
        setJoinPickerRow(null)
        setJoinGate(null)
        if (requestOnly) {
          setDirectory("discover")
          setDirectoryTick((value) => value + 1)
          setStatusMsg("Your request is pending approval")
        } else {
          setDirectory("my")
          if (communityLocalCacheAllowed()) {
            setLocalJoined((previous) => previous.includes(row.id) ? previous : [...previous, row.id])
          }
          setSelectedCommunityId(row.id)
          setStatusMsg("Membership confirmed — open Board or request Chat access")
        }
        window.setTimeout(() => setStatusMsg(null), 2800)
        return true
      }
      setJoinError(userFacingJoinError("join_failed"))
      addToast(userFacingJoinError("join_failed"), "error")
      return false
    } catch (e: any) {
      const msg = userFacingJoinError(e?.message || "join_failed")
      setJoinError(msg)
      addToast(msg, "error")
      return false
    } finally {
      joinBusyRef.current = false
      setJoinBusy(false)
    }
  }

  const handleAcceptCommunityInvitation = async (id: string): Promise<boolean> => {
    const invitation = durableInvitations.find((row) => row.id === id)
    if (!invitation?.invitationId) {
      addToast("This invitation is no longer available. Refresh and try again.", "error")
      setDirectoryTick((n) => n + 1)
      return false
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast("You are offline — reconnect to accept this invitation", "info")
      return false
    }
    try {
      const response = await fetch(`/api/communities/invitations/${encodeURIComponent(invitation.invitationId)}`, {
        method: "PATCH", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accept: true }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.ok !== true || payload?.durable !== true || payload?.accepted !== true) {
        throw new Error(payload?.error || "INVITATION_ACCEPT_FAILED")
      }
      setDurableInvitations((rows) => rows.filter((row) => row.invitationId !== invitation.invitationId))
      setDirectory("my")
      setSelectedCommunityId(id)
      setDirectoryTick((n) => n + 1)
      setHubKey((k) => k + 1)
      window.dispatchEvent(new CustomEvent("ghc:community-refresh", { detail: { communityId: id } }))
      addToast("Community invitation accepted", "success")
      return true
    } catch {
      addToast("Could not accept this invitation. Please try again.", "error")
      return false
    }
  }

  const handleDeclineCommunityInvitation = async (id: string): Promise<boolean> => {
    const invitation = durableInvitations.find((row) => row.id === id)
    if (!invitation?.invitationId) {
      addToast("This invitation is no longer available. Refresh and try again.", "error")
      setDirectoryTick((n) => n + 1)
      return false
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast("You are offline — reconnect to decline this invitation", "info")
      return false
    }
    try {
      const response = await fetch(`/api/communities/invitations/${encodeURIComponent(invitation.invitationId)}`, {
        method: "PATCH", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accept: false }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || payload?.ok !== true || payload?.durable !== true || payload?.accepted !== false) {
        throw new Error(payload?.error || "INVITATION_DECLINE_FAILED")
      }
      setDurableInvitations((rows) => rows.filter((row) => row.invitationId !== invitation.invitationId))
      setDirectoryTick((n) => n + 1)
      addToast("Invitation declined", "info")
      return true
    } catch {
      addToast("Could not decline this invitation. Please try again.", "error")
      return false
    }
  }

  const handleLeave = async (id: string, name: string) => {
    if (leaveCommunity) {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        addToast("You are offline — leave when reconnected", "info")
        return
      }
      let ok = false
      try {
        ok = await leaveCommunity(id)
      } catch {
        addToast("Could not leave this community. Please try again.", "error")
        return
      }
      if (ok) {
        // Mirror cache only after domain leave succeeds (Studio Class D)
        if (communityLocalCacheAllowed()) {
          setLocalJoined((prev) => prev.filter((x) => x !== id))
        }
        setLocalBoard((prev) => {
          if (!prev[id]) return prev
          const next = { ...prev }
          delete next[id]
          return next
        })
        addToast(`Left ${name}`, "info")
        if (selectedCommunityId === id) setSelectedCommunityId(null)
        return
      }
      addToast("Could not leave this community. Please try again.", "error")
      return
    }
    // No domain leave API: Studio cache-only leave; production must not fake leave
    if (communityLocalCacheAllowed()) {
      setLocalJoined((prev) => prev.filter((x) => x !== id))
      addToast(`Left ${name} (studio)`, "info")
      if (selectedCommunityId === id) setSelectedCommunityId(null)
      return
    }
    addToast("Leaving is temporarily unavailable.", "error")
  }

  const boardPostsFor = (row: CommunityRow) => {
    const fromConv = (row.boardPosts || []) as NonNullable<CommunityRow["boardPosts"]>
    // Class D local board only in Studio/demo — never production authority
    const extra = allowLocalBoardFallback() ? localBoard[row.id] || [] : []
    const map = new Map<string, (typeof fromConv)[0]>()
    ;[...fromConv, ...extra].forEach((p) => map.set(p.id, p))
    return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }

  const handleBoardPost = async (
    communityId: string,
    body: string,
    kind?: "text" | "question" | "resource"
  ): Promise<boolean> => {
    if (createBoardPost) {
      const ok = await createBoardPost(communityId, body, kind)
      if (ok) {
        setHubKey((k) => k + 1)
        return true
      }
      if (!allowLocalBoardFallback()) {
        addToast("Could not post to the board. Please try again.", "error")
        return false
      }
    } else if (!allowLocalBoardFallback()) {
      addToast("Board posting is unavailable right now.", "error")
      return false
    }
    // Studio/demo only — Class D local board cache (not production authority)
    const post = {
      id: `local_${Date.now()}`,
      communityId,
      authorId: "current-user",
      authorName: profile?.displayName || "You",
      body,
      kind: kind || "text",
      createdAt: Date.now(),
      likes: 0,
      comments: 0,
      isLocalCache: true,
    }
    setLocalBoard((prev) => ({
      ...prev,
      [communityId]: [post, ...(prev[communityId] || [])],
    }))
    addToast("Posted to board (studio cache)", "success")
    setHubKey((k) => k + 1)
    return true
  }

  if (selected) {
    const me = IdentityService.getCurrentUserId() || "current-user"
    const joined =
      isJoined(selected) ||
      selected.createdBy === me ||
      selected.createdBy === "current-user" ||
      isSameIdentity(selected.createdBy) ||
      Boolean(selected.groupRoles?.[me]) ||
      Boolean(selected.groupRoles?.["current-user"]) ||
      idListIncludes(selected.members || [], me) ||
      (selected.members || []).includes("current-user")
    const rules = normalizeRules(selected.rules)
    const rawRole =
      selected.createdBy === me ||
      selected.createdBy === "current-user" ||
      selected.groupRoles?.[me] === "owner" ||
      selected.groupRoles?.["current-user"] === "owner"
        ? "owner"
        : joined
          ? (selected.groupRoles?.[me] ||
              selected.groupRoles?.["current-user"] ||
              "member")
          : "guest"
    const role: "owner" | "admin" | "moderator" | "member" | "guest" =
      rawRole === "owner" ||
      rawRole === "admin" ||
      rawRole === "moderator" ||
      rawRole === "member" ||
      rawRole === "guest"
        ? rawRole
        : joined
          ? "member"
          : "guest"
    return (
      <div className="flex h-full min-w-0 max-w-full min-h-0 flex-col">
        <PremiumCommunityHub
          key={hubKey}
          community={{
            id: selected.id,
            name: selected.groupName || selected.participantName,
            description: selected.description,
            memberCount: communityMemberCount(selected),
            membershipState: resolveMembershipState(selected, me),
            privacy: normalizeCommunityPrivacy(selected.privacy),
            isJoined: joined,
            photo: selected.groupPhoto || selected.participantPhoto || selected.photo,
            cover: selected.groupPhoto || selected.photo,
            category: selected.category,
            rules,
            tags: selected.tags,
            region: selected.region,
            role,
            welcomeMessage: selected.welcomeMessage,
            boardUnread: selected.boardUnread,
            chatUnread: selected.chatUnread,
            isMuted: !!selected.isMuted,
          }}
          boardPosts={boardPostsFor(selected)}
          events={selected.events || []}
          cancelledEvents={(selected as any).cancelledEvents || []}
          polls={joined ? communityPollsById[selectedPollCacheKey] || [] : []}
          pollsLoading={joined && communityPollsReady[selectedPollCacheKey] !== true && communityPollsUnavailable[selectedPollCacheKey] !== true}
          pollsUnavailable={joined && communityPollsUnavailable[selectedPollCacheKey] === true}
          onCreatePoll={joined && communityPollsReady[selectedPollCacheKey] === true && communityPollsUnavailable[selectedPollCacheKey] !== true ? (input) => publishCommunityPoll(selected.id, input) : undefined}
          onVotePoll={joined && communityPollsReady[selectedPollCacheKey] === true && communityPollsUnavailable[selectedPollCacheKey] !== true ? (pollId, optionId) => voteCommunityPoll(selected.id, pollId, optionId) : undefined}
          onManageAnnouncement={async (announcementId, action, input) => {
            try {
              const response = await fetch(`/api/communities/${encodeURIComponent(selected.id)}/platform`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ action: `announcement_${action}`, announcementId, ...(input || {}) }) })
              const payload = await response.json().catch(() => ({}))
              if (!response.ok || payload?.durable !== true) { addToast(payload?.error || "Announcement change could not be saved", "error"); return false }
              setPlatformSnapshots((previous) => { const snapshot = previous[selected.id] || {}; const rows = Array.isArray(snapshot.announcements) ? snapshot.announcements : []; return { ...previous, [selected.id]: { ...snapshot, announcements: action === "delete" ? rows.filter((item: any) => item.id !== announcementId) : rows.map((item: any) => item.id === announcementId ? (action === "update" ? { ...item, ...input } : { ...item, pinned: action === "pin" }) : item) } } })
              addToast(action === "delete" ? "Announcement deleted" : action === "pin" ? "Announcement pinned" : "Announcement unpinned", "success")
              setHubKey((k) => k + 1)
              return true
            } catch { addToast("Could not reach the Community service", "error"); return false }
          }}
          onManageEvent={async (eventId, action) => {
            try {
              const response = await fetch(`/api/communities/${encodeURIComponent(selected.id)}/platform`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ action: action === "cancel" ? "event_cancel" : "event_restore", eventId }) })
              const payload = await response.json().catch(() => ({}))
              if (!response.ok || payload?.durable !== true) { addToast(payload?.error || "Event change could not be saved", "error"); return false }
              setPlatformSnapshots((previous) => { const snapshot = previous[selected.id] || {}; const rows = Array.isArray(snapshot.events) ? snapshot.events : []; return { ...previous, [selected.id]: { ...snapshot, events: action === "cancel" ? rows.map((item: any) => item.id === eventId ? { ...item, status: "cancelled" } : item) : rows.map((item: any) => item.id === eventId ? { ...item, status: "scheduled" } : item) } } })
              addToast(action === "cancel" ? "Event cancelled" : "Event restored", "success")
              setHubKey((k) => k + 1)
              return true
            } catch { addToast("Could not reach the Community service", "error"); return false }
          }}
          onManageResource={async (resourceId, action) => {
            try {
              const response = await fetch(`/api/communities/${encodeURIComponent(selected.id)}/platform`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ action: `resource_${action}`, resourceId }) })
              const payload = await response.json().catch(() => ({}))
              if (!response.ok || payload?.durable !== true) { addToast(payload?.error || "Resource change could not be saved", "error"); return false }
              setPlatformSnapshots((previous) => { const snapshot = previous[selected.id] || {}; const rows = Array.isArray(snapshot.resources) ? snapshot.resources : []; return { ...previous, [selected.id]: { ...snapshot, resources: action === "delete" ? rows.filter((item: any) => item.id !== resourceId) : rows.map((item: any) => item.id === resourceId ? { ...item, pinned: action === "pin" } : item) } } })
              addToast(action === "delete" ? "Resource removed" : action === "pin" ? "Resource pinned" : "Resource unpinned", "success")
              setHubKey((k) => k + 1)
              return true
            } catch { addToast("Could not reach the Community service", "error"); return false }
          }}
          onCreateResource={async (input) => {
            try {
              const response = await fetch(`/api/communities/${encodeURIComponent(selected.id)}/platform`, {
                method: "POST", credentials: "include", headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ action: "resource_upsert", ...input }),
              })
              const payload = await response.json().catch(() => ({}))
              if (!response.ok || payload?.durable !== true || !payload?.resource) {
                addToast(payload?.error || "Resource could not be published", "error")
                return false
              }
              setPlatformSnapshots((previous) => {
                const snapshot = previous[selected.id] || {}
                return { ...previous, [selected.id]: { ...snapshot, resources: [payload.resource, ...(Array.isArray(snapshot.resources) ? snapshot.resources.filter((item: any) => item.id !== payload.resource.id) : [])] } }
              })
              addToast("Resource published", "success")
              setHubKey((k) => k + 1)
              return true
            } catch {
              addToast("Resource could not be published. Check your connection and retry.", "error")
              return false
            }
          }}
          onRsvp={async (eventId, attending) => {
            if (!rsvpCommunityEvent) return false
            const ok = await rsvpCommunityEvent(selected.id, eventId, attending ? "going" : "declined")
            if (ok) setHubKey((k) => k + 1)
            return ok
          }}
          onSetRsvp={async (eventId, status) => {
            if (!rsvpCommunityEvent) return false
            const ok = await rsvpCommunityEvent(selected.id, eventId, status)
            if (ok) setHubKey((k) => k + 1)
            return ok
          }}
          onCreateEvent={
            createCommunityEvent
              ? async (input) => {
                  const ok = await createCommunityEvent(selected.id, {
                    title: input.title,
                    description: input.description,
                    startTime: input.startsAt,
                    endTime: input.endsAt,
                    location: input.location,
                    virtualLink: input.virtualLink,
                    category: input.category,
                  })
                  if (ok) setHubKey((k) => k + 1)
                  return ok
                }
              : undefined
          }
          canChat={joined}
          role={role}
          onBack={() => { setSelectedCommunityId(null); setCreatedSnapshot(null) }}
          onJoin={() => {
            beginJoin(selected)
          }}
          onAcceptInvitation={() => handleAcceptCommunityInvitation(selected.id)}
          onDeclineInvitation={() => handleDeclineCommunityInvitation(selected.id)}
          pendingJoinRequests={selected.pendingJoinRequests || []}
          inviteCandidates={(Array.isArray(candidates) ? candidates : [])
            .filter(
              (c: any) =>
                c?.id &&
                !(selected.members || []).includes(c.id) &&
                !(selected.invitedMembers || []).includes(c.id)
            )
            .slice(0, 12)
            .map((c: any) => ({
              id: c.id,
              name: c.name || c.id,
              photo: c.photo,
            }))}
          onApproveRequest={async (userId: string) => {
            if (!approveCommunityJoinRequest) {
              addToast("Approval unavailable", "error")
              return
            }
            const ok = await approveCommunityJoinRequest(selected.id, userId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onDeclineRequest={async (userId: string) => {
            if (!declineCommunityJoinRequest) {
              addToast("Decline unavailable", "error")
              return
            }
            const ok = await declineCommunityJoinRequest(selected.id, userId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onInviteMember={async (userId: string) => {
            if (!inviteCommunityMember) {
              addToast("Invite unavailable", "error")
              return
            }
            const ok = await inviteCommunityMember(selected.id, userId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onSetRole={async (userId, role) => {
            if (!ctx.setGroupRole) {
              addToast("Role update unavailable", "error")
              return
            }
            await ctx.setGroupRole(selected.id, userId, role)
            setHubKey((k) => k + 1)
          }}
          onRemoveMember={async (userId) => {
            if (!ctx.removeGroupMember) {
              addToast("Remove unavailable", "error")
              return
            }
            await ctx.removeGroupMember(selected.id, userId)
            setHubKey((k) => k + 1)
          }}
          onLeave={() =>
            handleLeave(selected.id, selected.groupName || selected.participantName)
          }
          onMute={async () => {
            const muted = !!selected.isMuted
            try {
              // unmuteConversation / muteConversation report their own success or failure toast and do
              // not throw on a rejected save, so no second success toast is added here.
              if (muted && unmuteConversation) {
                await unmuteConversation(selected.id)
              } else if (muteConversation) {
                await muteConversation(selected.id, 24 * 7)
              } else {
                addToast("Mute unavailable", "error")
              }
            } catch {
              addToast(muted ? "Could not unmute this community. Please try again." : "Could not mute this community. Please try again.", "error")
            }
            setHubKey((k) => k + 1)
          }}
          onOpenChat={() => {
            if (!joined) {
              addToast("Join this community to use Chat", "info")
              return
            }
            const communityId = selected.id
            const title = selected.groupName || selected.participantName || "Community"
            // Unmount heavy hub before switching tabs — reduces freeze risk
            setSelectedCommunityId(null)
            setCreatedSnapshot(null)
            const openThread = () => {
              window.dispatchEvent(
                new CustomEvent("ghc:open-conversation", {
                  detail: {
                    conversationId: communityId,
                    kind: "community",
                    title,
                  },
                })
              )
            }
            try {
              window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "messages" }))
              // Retry open — Messages may mount after tab switch
              window.setTimeout(openThread, 60)
              window.setTimeout(openThread, 220)
              window.setTimeout(openThread, 500)
            } catch {
              setTab?.("messages")
              window.setTimeout(openThread, 100)
            }
            addToast("Opening community chat in Messages", "info")
          }}
          onReplyToPost={async (postId, body) => {
            if (!replyToBoardPost) {
              addToast("Replies unavailable", "error")
              return
            }
            const ok = await replyToBoardPost(selected.id, postId, body)
            if (ok) setHubKey((k) => k + 1)
          }}
          onReactToPost={async (postId) => {
            if (!reactToBoardPost) return
            const ok = await reactToBoardPost(selected.id, postId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onPinPost={async (postId) => {
            if (!pinBoardPost) return
            const ok = await pinBoardPost(selected.id, postId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onUnpinPost={async (postId) => {
            if (!unpinBoardPost) return
            const ok = await unpinBoardPost(selected.id, postId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onUnhidePost={async (postId) => {
            if (!unhideBoardPost) return
            const ok = await unhideBoardPost(selected.id, postId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onTransitionLifecycle={async (next) => {
            if (!transitionCommunityLifecycle) return
            const ok = await transitionCommunityLifecycle(selected.id, next)
            if (ok) setHubKey((k) => k + 1)
          }}
          onReportCommunity={async (input) => {
            if (!reportCommunityContent) return
            await reportCommunityContent(selected.id, input)
          }}
          onHidePost={async (postId) => {
            if (!hideBoardPost) return
            const ok = await hideBoardPost(selected.id, postId)
            if (ok) setHubKey((k) => k + 1)
          }}
          onCreateAnnouncement={async (input) => {
            if (!createCommunityAnnouncement) {
              addToast("Announcements unavailable", "error")
              return false
            }
            const ok = await createCommunityAnnouncement(selected.id, input)
            if (ok) setHubKey((k) => k + 1)
            return ok
          }}
          announcements={(selected.announcements || []) as never[]}
          onPost={(body: string, kind?: "text" | "question" | "resource") =>
            handleBoardPost(selected.id, body, kind)
          }
          // Until the canonical public member-directory RPC is installed, do not
          // invent member display names from opaque user IDs or expose those IDs as labels.
          memberPreview={joined ? [{
            id: "current-user",
            name: profile?.displayName || "You",
            role: role === "guest" ? "member" : role,
          }] : []}
        />
      </div>
    )
  }

  return (
    <div className="gh-communities-shell gh-world-community flex h-full min-h-0 flex-col overflow-hidden bg-background" data-gh-design-system="v3" data-gh-module="communities" data-gh-experience="mainnet-run684" role="region" aria-label={msg("communityTitle")}>
      <CollapsingAppHeader
        title={msg("communityTitle")}
        className="gh-experience-section-header gh-experience-section-header--communities"
        compact={headerCompact}
        hidden={headerHidden}
        leading={
          <button
            type="button"
            onClick={() => {
              // Canonical shell navigation — Home tab (no reload / no history hack)
              if (!navigateTo("home")) setTab?.("home")
            }}
            className="gh-hit-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-muted active:scale-95"
            aria-label="Back to Home"
          >
            <ArrowLeft size={18} strokeWidth={2.25} aria-hidden />
          </button>
        }
        compactLeading={
          <button
            type="button"
            onClick={() => {
              if (!navigateTo("home")) setTab?.("home")
            }}
            className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground active:scale-95"
            aria-label="Back to Home"
          >
            <ArrowLeft size={16} strokeWidth={2.25} aria-hidden />
          </button>
        }
        actions={
          <div className="flex items-center gap-1.5">
            <PremiumSurfaceActions />
            <button
              type="button"
              onClick={openCreateCommunity}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--gh-green)] px-2.5 text-[12px] font-bold text-white shadow-sm"
              aria-label={msg("create") + " " + msg("communityTitle")}
            >
              <Plus size={16} strokeWidth={2.5} />
              {msg("create")}
            </button>
          </div>
        }
        secondary={
          <FilterPanel
            title="Community search"
            resultCount={visibleGroups.length}
            activeCount={Number(Boolean(searchQuery.trim())) + Number(directory === "discover" && categoryFilter !== "all") + Number(directory === "discover" && privacyFilter !== "all") + Number((directory === "my" || directory === "managed") && communityAttentionFilter !== "all")}
            persistentContent={<div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <GHCSearchField
                 enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={msg("searchCommunity")}
                aria-label={msg("searchCommunity")}
                className="min-h-10 w-full rounded-xl border border-border bg-card py-1.5 pl-9 pr-10 text-[13px] text-foreground outline-none transition focus:border-primary/40 focus:ring-2 focus:ring-primary/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="gh-hit-44 absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              ) : null}
            </div>}
          >
            <FilterSummary className="mt-2" items={[
              ...(searchQuery ? [{ id: "search", label: `Search: ${searchQuery}`, onRemove: () => setSearchQuery("") }] : []),
              ...(directory === "discover" && categoryFilter !== "all" ? [{ id: "category", label: `Topic: ${categoryFilter}`, onRemove: () => setCategoryFilter("all") }] : []),
              ...(directory === "discover" && privacyFilter !== "all" ? [{ id: "privacy", label: `Access: ${privacyFilterLabel(privacyFilter)}`, onRemove: () => setPrivacyFilter("all") }] : []),
              ...((directory === "my" || directory === "managed") && communityAttentionFilter !== "all" ? [{ id: "attention", label: `Attention: ${communityAttentionFilter}`, onRemove: () => setCommunityAttentionFilter("all") }] : []),
            ]} onClearAll={() => { setSearchQuery(""); setCategoryFilter("all"); setPrivacyFilter("all"); setCommunityAttentionFilter("all") }} />



            {directory === "discover" ? (
              <>
                <div className="mt-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={categoryFilter === cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                        categoryFilter === cat
                          ? "bg-[var(--gh-green)] text-white"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {cat === "all" ? msg("allTopics") : cat}
                    </button>
                  ))}
                  <label className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                    <span className="sr-only">Sort</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold text-foreground"
                    >
                      <option value="recent">Recent</option>
                      <option value="unread">Needs attention</option>
                      <option value="active">Most members</option>
                      <option value="name">Name</option>
                    </select>
                  </label>
                </div>
                <div className="mt-1.5 flex items-center gap-2 overflow-x-auto scrollbar-hide" aria-label="Access filter">
                  {(["all", "public", "request", "invite"] as CommunityPrivacyFilter[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={privacyFilter === id}
                      onClick={() => setPrivacyFilter(id)}
                      className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                        privacyFilter === id
                          ? "bg-sky-700 text-white"
                          : "border border-border/70 bg-card text-muted-foreground"
                      }`}
                    >
                      {privacyFilterLabel(id)}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-2">
                {directory === "managed" ? (
                  <div className="flex min-w-0 gap-1 overflow-x-auto scrollbar-hide" aria-label="Managed community attention filter">
                    {(["all", "requests", "board", "chat"] as CommunityAttentionFilter[]).map((id) => (
                      <button key={id} type="button" aria-pressed={communityAttentionFilter === id} onClick={() => setCommunityAttentionFilter(id)} className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${communityAttentionFilter === id ? "bg-[var(--gh-green)] text-white" : "border border-border/70 bg-card text-muted-foreground"}`}>
                        {id === "all" ? "All" : id === "requests" ? "Requests" : id === "board" ? "Board" : "Chat"}
                      </button>
                    ))}
                  </div>
                ) : null}
                <label className="shrink-0 text-[11px] text-muted-foreground">
                  <span className="sr-only">Sort</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold text-foreground"
                  >
                    <option value="recent">Recent</option>
                    <option value="unread">Needs attention</option>
                    <option value="active">Most members</option>
                    <option value="name">Name</option>
                  </select>
                </label>
              </div>
            )}
          </FilterPanel>
        }
      />
      <div className="mx-3 mt-1 flex min-w-0 gap-1 overflow-x-auto rounded-xl border border-border/50 bg-muted/50 p-1 scrollbar-hide" role="tablist" aria-label="Community directory" data-community-directory-tabs="true" onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
        event.preventDefault()
        const tabs: DirectoryTab[] = ["my", "managed", "invitations", "discover"]
        const current = tabs.indexOf(directory)
        const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length
        changeDirectory(tabs[next])
        const target = event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]
        target?.focus()
      }}>
              <button
                type="button"
                role="tab"
                aria-selected={directory === "my"}
                tabIndex={directory === "my" ? 0 : -1}
                onClick={() => changeDirectory("my")}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  directory === "my"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Users size={14} aria-hidden />
                {msg("myCommunities")} ({myCommunities.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={directory === "managed"}
                tabIndex={directory === "managed" ? 0 : -1}
                onClick={() => changeDirectory("managed")}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  directory === "managed"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Shield size={14} aria-hidden />
                Managed ({managedCommunities.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={directory === "invitations"}
                tabIndex={directory === "invitations" ? 0 : -1}
                onClick={() => changeDirectory("invitations")}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  directory === "invitations"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MailOpen size={14} aria-hidden />
                Invitations ({invitationCommunities.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={directory === "discover"}
                tabIndex={directory === "discover" ? 0 : -1}
                onClick={() => changeDirectory("discover")}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  directory === "discover"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Compass size={14} aria-hidden />
                {msg("discover")} ({discoverCommunities.length})
              </button>
      </div>

      {directory === "discover" && (outgoingRequestsLoading || outgoingRequestsUnavailable || outgoingJoinRequests.length > 0) ? (
        <section className="mx-3 mt-2 rounded-xl border border-border/70 bg-card p-3" aria-label="Your pending community join requests">
          <div className="flex items-center justify-between gap-2"><h2 className="text-xs font-bold text-foreground">Your pending requests</h2><span className="text-[10px] text-muted-foreground">{outgoingJoinRequests.length}</span></div>
          {outgoingRequestsLoading ? <p className="mt-2 text-[11px] text-muted-foreground">Checking request status…</p> : outgoingRequestsUnavailable ? <p className="mt-2 text-[11px] text-muted-foreground">Request status is temporarily unavailable. Your pending requests have not been changed.</p> : outgoingJoinRequests.length ? (
            <ul className="mt-2 space-y-2">{outgoingJoinRequests.map((request) => <li key={request.communityId} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-2"><div className="min-w-0"><p className="truncate text-xs font-semibold text-foreground">{request.communityName}</p><p className="text-[10px] text-muted-foreground">Waiting for a community manager</p></div><button type="button" disabled={cancellingRequestId === request.communityId} onClick={() => void cancelOutgoingJoinRequest(request.communityId)} className="min-h-9 shrink-0 rounded-lg border border-border px-2.5 text-[10px] font-bold text-foreground disabled:opacity-50">{cancellingRequestId === request.communityId ? "Cancelling…" : "Cancel"}</button></li>)}</ul>
          ) : <p className="mt-2 text-[11px] text-muted-foreground">You have no pending join requests.</p>}
        </section>
      ) : null}

      <div className="sr-only" role="status" aria-live="polite">
        {statusMsg || (directoryLoading ? "Loading communities" : "")}
      </div>
      {directoryDurable === false && !directoryLoading ? (
        <div className="mx-3 mt-2 rounded-[1.25rem] border border-border/60 bg-muted/40 px-3.5 py-2 text-[11px] leading-snug text-muted-foreground" role="status">
          Some community details may be out of date. Refresh to check for the latest updates.
        </div>
      ) : null}
      {!directoryLoading && (searchQuery.trim() || (directory === "discover" && categoryFilter !== "all") || directoryOffset > 0) && !directoryServerFilterAvailable ? (
        <div className="mx-3 mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="status">Search is currently limited to communities already loaded. Try a broader search or refresh the directory.</div>
      ) : null}
      {isOffline ? (
        <div className="mx-3 mt-2 rounded-[1.25rem] border border-amber-200/80 bg-amber-50/90 px-3.5 py-2.5 text-[12px] text-amber-950 shadow-sm dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="status">
          <p className="font-semibold">You&apos;re offline</p>
          <p className="mt-0.5 text-[11px] leading-snug opacity-90">Showing communities already on this device. Directory updates when you reconnect.</p>
        </div>
      ) : null}
      {directoryError && !directoryLoading ? (
        <div className="mx-3 mt-2 rounded-[1.25rem] border border-border/60 bg-card px-3.5 py-2.5">
          <FilterResultState state="error" title="Community directory unavailable" description={directoryError} onRetry={reloadDirectory} />
        </div>
      ) : null}
      <div
        className="gh-scroll-stable min-h-0 flex-1 overflow-y-auto overscroll-y-contain scrollbar-hide" style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
        onScroll={onHeaderScroll}
      >
        <div className="mx-auto max-w-2xl space-y-2.5 px-3 pb-8 pt-2 sm:px-5" role="region" aria-label="Community directory">
          {directory === "my" && myCommunities.length > 0 ? (
            <section className="rounded-[1.35rem] border border-border/60 bg-card p-3.5 shadow-sm" aria-label="Community action center">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-foreground">Your community pulse</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">See what needs your attention across every community without opening them one by one.</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {communityPulse.total > 0 ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white">{communityPulse.total} to review</span>
                  ) : (
                    <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold text-muted-foreground">Caught up</span>
                  )}
                  {communityAttentionFilter !== "all" ? (
                    <button type="button" onClick={() => setCommunityAttentionFilter("all")} className="min-h-7 text-[10px] font-semibold text-primary underline-offset-2 hover:underline">Clear focus</button>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button type="button" aria-pressed={communityAttentionFilter === "board"} onClick={() => { setDirectory("my"); setCommunityAttentionFilter(communityAttentionFilter === "board" ? "all" : "board") }} className={`rounded-xl border px-2 py-2.5 text-left transition hover:bg-muted ${communityAttentionFilter === "board" ? "border-primary/50 bg-primary/10" : "border-border/60 bg-muted/35"}`}>
                  <span className="block text-sm font-extrabold text-foreground">{communityPulse.boardUnread}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground">Board updates</span>
                </button>
                <button type="button" aria-pressed={communityAttentionFilter === "chat"} onClick={() => { setDirectory("my"); setCommunityAttentionFilter(communityAttentionFilter === "chat" ? "all" : "chat") }} className={`rounded-xl border px-2 py-2.5 text-left transition hover:bg-muted ${communityAttentionFilter === "chat" ? "border-primary/50 bg-primary/10" : "border-border/60 bg-muted/35"}`}>
                  <span className="block text-sm font-extrabold text-foreground">{communityPulse.chatUnread}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground">Chat unread</span>
                </button>
                <button type="button" aria-pressed={communityAttentionFilter === "requests"} onClick={() => { setDirectory("my"); setCommunityAttentionFilter(communityAttentionFilter === "requests" ? "all" : "requests") }} className={`rounded-xl border px-2 py-2.5 text-left transition hover:bg-muted ${communityAttentionFilter === "requests" ? "border-primary/50 bg-primary/10" : "border-border/60 bg-muted/35"}`}>
                  <span className="block text-sm font-extrabold text-foreground">{communityPulse.requestsToReview}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground">Requests</span>
                </button>
              </div>
            </section>
          ) : null}

          <div className="flex items-center gap-2 rounded-xl border border-emerald-200/60 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900/40 dark:bg-emerald-950/25">
            <Sparkles size={14} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />
            <p className="min-w-0 truncate text-[11px] font-semibold text-emerald-900 dark:text-emerald-100">{workflow("board")}</p>
            <span className="hidden min-w-0 truncate text-[10px] text-emerald-800/75 dark:text-emerald-200/70 sm:inline">{workflow("boardPostsEvents")}</span>
          </div>

          {directoryLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading communities">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse rounded-[1.25rem] border border-border/40 bg-card p-3.5 shadow-sm">
                  <div className="flex gap-3">
                    <div className="h-11 w-11 rounded-xl bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-36 rounded bg-muted" />
                      <div className="h-2.5 w-48 rounded bg-muted/70" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!directoryLoading && directory === "my" && myCommunities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-4 text-center">
              <p className="text-sm font-semibold text-foreground">No communities joined yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Discover public spaces — or create your own local chapter.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => changeDirectory("discover")}
                  className="min-h-10 rounded-full bg-[var(--gh-green)] px-4 text-[12px] font-bold text-white"
                >
                  Discover communities
                </button>
                <button
                  type="button"
                  onClick={openCreateCommunity}
                  className="min-h-10 rounded-full border border-border px-4 text-[12px] font-bold text-foreground"
                >
                  Create one
                </button>
              </div>
              <div className="mt-4 space-y-2 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Suggested for you
                </p>
                {discoverCommunities.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setJoinGate(c)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left hover:border-emerald-300"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--gh-green)] text-sm font-bold text-white">
                      {(c.groupName || "?")[0]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{c.groupName}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {c.region ? `${c.region} · ` : ""}
                        {c.description?.slice(0, 48) || c.category}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700">Join</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {directory === "discover" &&
          isDemoDataAllowed() && communityGroups.every((c) => String(c.id).startsWith("demo-community-")) &&
          fromState.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
              Sample communities for preview — including local chapters. Create your own GreenHaven space anytime.
            </p>
          ) : null}

          {!directoryLoading && visibleGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
              <p className="text-[14px] font-bold text-foreground">
                {directory === "invitations" && invitationsUnavailable
                  ? "Invitations could not be verified"
                  : directory === "my"
                  ? myCommunities.length === 0
                    ? "No communities yet"
                    : "No communities match your search"
                  : directory === "invitations"
                    ? invitationCommunities.length === 0 ? "No pending invitations" : "No invitations match your search"
                    : directory === "managed"
                      ? managedCommunities.length === 0 ? "No managed communities yet" : "No managed communities match your search"
                      : discoverCommunities.length === 0
                        ? myCommunities.length > 0
                          ? "You're already in every community we found"
                          : "No communities to discover yet"
                        : "No communities match"}
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {directory === "invitations" && invitationsUnavailable
                  ? "Invitations could not be verified"
                  : directory === "my"
                  ? myCommunities.length === 0
                    ? "Join a space from Discover, or create one for your city or interest."
                    : "Clear search to see all of your communities."
                  : directory === "invitations"
                    ? "Invitations sent to your GreenHaven identity will appear here. Check again when someone invites you."
                    : directory === "managed"
                      ? "Communities where you are an owner, admin or moderator will appear here."
                      : discoverCommunities.length === 0
                        ? "Create a new space, or open My communities for spaces you already joined."
                        : "Try another search or category."}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {directory === "invitations" && invitationsUnavailable ? (
                  <button
                    type="button"
                    onClick={() => setDirectoryTick((n) => n + 1)}
                    className="rounded-full border border-border px-4 py-2 text-[12px] font-bold text-foreground"
                  >
                    Retry invitations
                  </button>
                ) : directory === "invitations" ? (
                  <button
                    type="button"
                    onClick={() => changeDirectory("discover")}
                    className="rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white"
                  >
                    Discover communities
                  </button>
                ) : directory === "my" ? (
                  <button
                    type="button"
                    onClick={() => changeDirectory("discover")}
                    className="rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white"
                  >
                    Discover communities
                  </button>
                ) : myCommunities.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => changeDirectory("my")}
                    className="rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white"
                  >
                    Open My communities ({myCommunities.length})
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={openCreateCommunity}
                  className="rounded-full border border-border bg-card px-4 py-2 text-[12px] font-bold text-foreground"
                >
                  Create community
                </button>
              </div>
            </div>
          ) : null}

          {visibleGroups.length > 0 ? (
            <>
            <p className="px-0.5 text-[11px] font-medium text-muted-foreground" aria-live="polite">
              {visibleGroups.length}{" "}
              {directory === "discover" ? "to discover" : directory === "managed" ? "managed by you" : "in My communities"}
              {searchQuery.trim() ? " matching search" : ""}
            </p>
            <div className="gh-community-directory-grid">
            {visibleGroups.map((community) => {
              const joined = isJoined(community)
              const isSample = String(community.id).startsWith("demo-community-")
              const viewerId = IdentityService.getCurrentUserId() || ""
              const membershipState = resolveMembershipState(community, viewerId)
              const membershipStatus = membershipState === "pending" || membershipState === "invited" ? membershipState : undefined
              const roleEntry = Object.entries(community.groupRoles || {}).find(([memberId]) => isSameIdentity(memberId))
              const role = community.createdBy && isSameIdentity(community.createdBy)
                ? "owner"
                : normalizeCommunityRole(String(roleEntry?.[1] || ""), joined ? "member" : "guest")
              return (
                <GroupCard
                  key={community.id}
                  id={community.id}
                  groupName={community.groupName || community.participantName}
                  lastSenderName={community.participantName || "Community"}
                  lastMessage={
                    community.description ||
                    community.lastMessage ||
                    "Open for posts, events and member chat"
                  }
                  lastMessageTime={community.lastMessageTime || Date.now()}
                  memberCount={communityMemberCount(community)}
                  onlineCount={0}
                  unreadCount={community.unreadCount || 0}
                  boardUnread={community.boardUnread || 0}
                  chatUnread={community.chatUnread || 0}
                  isJoined={joined}
                  membershipStatus={membershipStatus}
                  onAcceptInvite={membershipStatus === "invited" ? () => handleAcceptCommunityInvitation(community.id) : undefined}
                  onDeclineInvite={membershipStatus === "invited" ? () => handleDeclineCommunityInvitation(community.id) : undefined}
                  category={community.category || "community"}
                  privacy={community.privacy}
                  region={community.region}
                  role={role}
                  isSample={isSample}
                  coverImage={community.groupPhoto || community.photo}
                  groupAvatar={community.participantPhoto || community.groupPhoto}
                  onClick={() => setSelectedCommunityId(community.id)}
                  joinLabel={
                    resolveJoinCta({
                      privacy: community.privacy,
                      viewerIsMember: joined,
                      pendingRequest: membershipStatus === "pending" || (membershipStatus as string | undefined) === "requested",
                      isOwner: role === "owner",
                    }).label
                  }
                  onJoin={!joined && !membershipStatus ? () => setJoinGate(community) : undefined}
                />
              )
            })}
            </div>
            {directoryHasMore && directoryOffset < 100000 ? <button type="button" disabled={directoryLoadingMore} onClick={() => setDirectoryOffset((value) => value + 100)} className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground disabled:opacity-60" aria-live="polite">{directoryLoadingMore ? "Loading more communities…" : "Load more communities"}</button> : null}
            </>
          ) : directory === "discover" ? (
            <EmptyState
              variant="communities"
              title={searchQuery || privacyFilter !== "all" || categoryFilter !== "all" ? "No communities match" : "Find or start a community"}
              description={
                searchQuery
                  ? `No results for “${searchQuery}”. Try another keyword — or create a community.`
                  : privacyFilter !== "all" || categoryFilter !== "all"
                    ? "No communities match these filters. Clear filters or create a new community."
                    : "Board = posts & events · Chat = member conversation. Create one if nothing fits."
              }
              action={{ label: "Create community", onClick: openCreateCommunity }}
              secondaryAction={
                searchQuery || privacyFilter !== "all" || categoryFilter !== "all"
                  ? {
                      label: "Clear filters",
                      onClick: () => {
                        setSearchQuery("")
                        setPrivacyFilter("all")
                        setCategoryFilter("all")
                      },
                    }
                  : {
                      label: "Retry directory",
                      onClick: () => setDirectoryTick((n) => n + 1),
                    }
              }
            />
          ) : directory === "managed" ? (
            <EmptyState
              variant="communities"
              title="No communities to manage"
              description="Communities you own or help moderate will appear here. Management access follows your server-confirmed community role."
              action={{ label: "Explore communities", onClick: () => changeDirectory("discover") }}
              secondaryAction={{ label: "Create community", onClick: openCreateCommunity }}
            />
          ) : null}
        </div>
      </div>

      {joinGate ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-gate-title"
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-xl sm:rounded-3xl"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 id="join-gate-title" className="text-lg font-bold text-foreground">
                  {joinGate.groupName || joinGate.participantName}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
                  <span className="capitalize">{joinGate.privacy || "public"}</span>
                  <span>·</span>
                  <span>{joinGate.members?.length || 0} members</span>
                  {joinGate.region ? (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin size={12} aria-hidden /> {joinGate.region}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJoinGate(null)}
                className="rounded-full p-2 text-muted-foreground hover:bg-muted"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-[13px] leading-relaxed text-foreground/90">
              {joinGate.description || "A space for posts, events, and member chat."}
            </p>
            <p className="mt-2 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-[12px] text-muted-foreground">
              {privacyJoinHint(joinGate.privacy)}
            </p>
            {normalizeRules(joinGate.rules).length > 0 ? (
              <div className="mt-4 rounded-2xl border border-border bg-muted/40 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Rules — please read before joining
                </p>
                <ul className="mt-2 space-y-1.5 text-[13px] text-foreground">
                  {normalizeRules(joinGate.rules).map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-emerald-600">{i + 1}.</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setJoinGate(null)}
                disabled={joinBusy}
                className="gh-btn gh-btn-secondary min-h-11 flex-1 disabled:opacity-60"
              >
                Not now
              </button>
              <button
                type="button"
                disabled={joinBusy}
                onClick={() => {
                  const row = joinGate
                  setJoinGate(null)
                  if (!row) return
                  beginJoin(row)
                }}
                className="gh-btn gh-btn-primary min-h-11 flex-1 disabled:pointer-events-none disabled:opacity-60"
                aria-busy={joinBusy}
              >
                {joinBusy
                  ? "Working…"
                  : ["invite-only", "invite", "private", "approval", "request"].includes(
                        String(joinGate.privacy || "").toLowerCase(),
                      )
                    ? "Request to join"
                    : "Join community"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CreateGroupModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        error={createSubmitError}
        onSubmit={async (data: CreateGroupFormData) => {
          setCreateSubmitError(null)
          const id = await createGroup(data)
          if (!id) {
            setCreateSubmitError("Payment or server confirmation did not complete. Your details are preserved; retry or switch the fee method. If a Pi payment may have succeeded, check payment status before trying again.")
            return false
          }
          setCreateSubmitError(null)
          setShowCreate(false)
          try {
            window.dispatchEvent(new CustomEvent("ghc:wallet-synced", { detail: { reason: "community-create-fee" } }))
            window.dispatchEvent(new CustomEvent("ghc:wallet-refresh", { detail: { reason: "community-create-fee" } }))
          } catch { /* */ }
          // Creator is always a member — mirror join id so My list updates even when
          // identity id drifts between "current-user" and Pi uid before rehydrate.
          setLocalJoined((prev) => (prev.includes(id) ? prev : [...prev, id]))
          setDirectory("my")
          const me = IdentityService.getCurrentUserId() || "current-user"
          const snapshot = {
            id,
            participantId: "",
            participantName: data.name,
            participantPhoto: data.coverImage || "/placeholder.svg?height=80&width=80",
            groupName: data.name,
            groupPhoto: data.coverImage,
            photo: data.coverImage,
            conversationType: "group" as const,
            kind: "community",
            communityId: id,
            isCommunity: true,
            description: data.description,
            privacy: data.privacy || "public",
            category: data.category,
            welcomeMessage: data.welcomeMessage,
            rules: data.rules,
            members: [me],
            groupRoles: { [me]: "owner" },
            createdBy: me,
            messages: [],
            lastMessage: "Community created · Board is ready",
            lastMessageTime: Date.now(),
            unread: false,
            online: false,
            boardPosts: [],
          } as CommunityRow
          setCreatedSnapshot(snapshot)
          setSelectedCommunityId(id)
          setHubKey((k) => k + 1)
          // Toast already fired in createGroup — avoid double toast
          return true
        }}
      />

      <CommunityJoinReasonPicker
        open={!!joinPickerRow}
        rules={normalizeRules(joinPickerRow?.rules)}
        communityName={joinPickerRow?.groupName || joinPickerRow?.participantName}
        busy={joinBusy}
        error={joinError}
        onConfirm={(reasons) => {
          if (joinPickerRow) void ensureInStateAndJoin(joinPickerRow, reasons)
        }}
        onCancel={() => {
          if (!joinBusy) {
            setJoinPickerRow(null)
            setJoinError(null)
          }
        }}
      />
    </div>
  )
}
