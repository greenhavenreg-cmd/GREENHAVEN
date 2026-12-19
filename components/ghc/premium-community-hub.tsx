"use client"

import { confirmDialog } from "@/lib/ui/global-interactions"
/**
 * Premium community detail hub — Community ≠ Chat.
 * Board: posts, announcements, polls, events, discussion.
 * Chat: realtime member conversation (Messaging domain, community type).
 */

import { formatCommunityRole, communityRoleBadgeClass } from "@/lib/community/role-labels"
import { socialListCommunityPosts } from "@/lib/social/client"
import { isStrictlyOlderFeedCursor } from "@/lib/feed/phase5-feed-primitives"
import type { Post } from "@/lib/ghc-types"
import { CommunityCanonicalPostCard } from "./community-canonical-post-card"
import { CommunityReadOnlyPostCard } from "./community-read-only-post-card"
import { CommunityMembershipHistory } from "./community-membership-history"
import { useCallback, useMemo, useState, useEffect, useRef } from "react"
import { onCloseTransientUI } from "@/lib/transient-ui"
import {
  ArrowLeft,
  Bell,
  Calendar,
  Hash,
  MessageSquare,
  Shield,
  Users,
  Megaphone,
  BarChart3,
  Settings2,
  Pin,
  MapPin,
  Sparkles,
  VolumeX,
  Timer,
  MessageCircle,
  Share2,
  RefreshCw,
  Search,
  Plus,
  MoreHorizontal,
  ChevronDown,
} from "lucide-react"
import { shareText } from "@/lib/pi-native"
import { LazyImage } from "./lazy-image"
import { resolveDisplayUrl } from "@/lib/media/resolve-display-url"
import {
  AnnouncementCard,
  PollCard,
  EventCard,
} from "./community-features-ui"
import { CommunityPeopleYouMayKnow } from "./community-people-you-may-know"
import { PinnedResourceCard } from "./community-features-ui"
import { CommunityOutcomeCard } from "./community-outcome-card"
import { buildCommunityOutcome } from "@/lib/domains/adapters/community-outcome"
import { buildCommunityFeed } from "@/lib/domains/adapters/community-feed"
import { buildCommunityActivityDigest } from "@/lib/domains/adapters/community-activity-digest"
import { CommunityMemberWelcome } from "@/components/ghc/community-member-welcome"
import {
  buildMemberWelcomeModel,
  markWelcomeComplete,
  markChecklistStep,
  type OnboardingStepId,
} from "@/lib/domains/adapters/community-member-onboarding"
import { loadLocalJoinReasons } from "@/lib/domains/adapters/community-membership-adapter"
import {
  listModerationLog,
  listCommunityReports,
  buildGovernanceModel,
  buildHealthSnapshot,
  buildAdminHealthAnalytics,
  resolveCommunityReport,
  resolveLifecycle,
  lifecycleLabel,
  suggestLifecycleTransition,
  governanceDurabilityLabel,
} from "@/lib/domains/adapters/community-governance"
import { buildPeopleYouMayKnowInCommunity } from "@/lib/domains/adapters/community-people-you-may-know"
import {
  buildCommunityParticipationHub,
  formatEventWhen,
} from "@/lib/domains/adapters/community-participation-hub"
import { IdentityService } from "@/lib/identity/identity-service"
import { useGHC } from "@/contexts/ghc-context"
import { getPublicSiteOrigin } from "@/lib/site-url"
import {
  getUpcomingEvents,
  getActivePolls,
  type Announcement,
  type Poll,
  type ScheduledEvent,
} from "@/lib/community-features-engine"

export type CommunityHubTab =
  | "board"
  | "announcements"
  | "discussion"
  | "chat"
  | "events"
  | "resources"
  | "members"
  | "about"
  | "mod"

type CommunitySummary = {
  id: string
  name: string
  description?: string
  memberCount: number
  privacy: "public" | "private" | "request" | "invite"
  membershipState?: "discoverable" | "invited" | "pending" | "member" | "moderator" | "admin" | "owner" | "blocked" | "unavailable"
  isJoined: boolean
  photo?: string
  cover?: string
  category?: string
  rules?: string[]
  tags?: string[]
  region?: string
  role?: "owner" | "admin" | "moderator" | "member" | "guest"
  welcomeMessage?: string
  boardUnread?: number
  chatUnread?: number
  /** User muted this community's notifications */
  isMuted?: boolean
  samplePosts?: { id: string; author: string; excerpt: string }[]
}

function sortCommunityBoardPosts(posts: any[], mode: "new" | "hot" | "top"): any[] {
  const now = Date.now()
  const engagementScore = (post: any) =>
    Math.max(0, Number(post.likes ?? post.likeCount ?? 0) || 0) +
    2 * Math.max(0, Number(post.comments ?? post.commentCount ?? (Array.isArray(post.replies) ? post.replies.length : 0)) || 0) +
    3 * Math.max(0, Number(post.shares ?? post.shareCount ?? 0) || 0)
  return [...posts].sort((a, b) => {
    const pinned = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    if (pinned) return pinned
    const aTime = Math.max(0, Number(a.createdAt) || 0)
    const bTime = Math.max(0, Number(b.createdAt) || 0)
    if (mode === "top") {
      const score = engagementScore(b) - engagementScore(a)
      if (score) return score
    } else if (mode === "hot") {
      const hotScore = (post: any) => engagementScore(post) / Math.pow(Math.max(1, (now - Math.max(0, Number(post.createdAt) || 0)) / 3_600_000) + 2, 0.7)
      const score = hotScore(b) - hotScore(a)
      if (score) return score
    }
    return (bTime - aTime) || String(b.id || "").localeCompare(String(a.id || ""))
  })
}

function toCanonicalCommunityPost(raw: Record<string, any>): Post {
  const likes = Math.max(0, Number(raw.likes ?? raw.likeCount ?? 0) || 0)
  const comments = Math.max(0, Number(raw.commentCount ?? raw.comments ?? 0) || 0)
  const shares = Math.max(0, Number(raw.shares ?? 0) || 0)
  return {
    id: String(raw.id || ""),
    authorId: String(raw.authorId || ""),
    authorName: String(raw.authorName || raw.author || "Member"),
    authorPhoto: String(raw.authorPhoto || raw.photo || ""),
    content: String(raw.content ?? raw.body ?? raw.excerpt ?? ""),
    images: Array.isArray(raw.images) ? raw.images.filter((value: unknown): value is string => typeof value === "string") : [],
    video: typeof raw.video === "string" ? raw.video : null,
    pdf: typeof raw.pdf === "string" ? raw.pdf : null,
    pdfName: typeof raw.pdfName === "string" ? raw.pdfName : null,
    likes,
    comments: [],
    createdAt: Math.max(0, Number(raw.createdAt || 0) || 0),
    upvoteCount: Math.max(0, Number(raw.upvoteCount || 0) || 0),
    downvoteCount: Math.max(0, Number(raw.downvoteCount || 0) || 0),
    viewerCurationChoice: raw.viewerCurationChoice === "upvote" || raw.viewerCurationChoice === "downvote" ? raw.viewerCurationChoice : undefined,
    reactionCounts: raw.reactionCounts && typeof raw.reactionCounts === "object" ? raw.reactionCounts : {},
    viewerReactions: Array.isArray(raw.viewerReactions) ? raw.viewerReactions.filter((value: unknown): value is string => typeof value === "string") : [],
    savedByMe: raw.savedByMe === true,
    visibility: raw.visibility === "followers" || raw.visibility === "mutuals" || raw.visibility === "private" ? raw.visibility : "public",
    communityId: typeof raw.communityId === "string" ? raw.communityId : undefined,
    communityName: typeof raw.communityName === "string" ? raw.communityName : undefined,
    shares,
    engagement: { likes, comments, shares, views: 0, saves: 0, clicks: 0, avgEngagementTime: 0 },
  }
}

const ROLE_BADGE: Record<string, string> = {
  owner: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  admin: "bg-violet-100 text-violet-900 dark:bg-violet-950/50 dark:text-violet-200",
  moderator: "bg-sky-100 text-sky-900 dark:bg-sky-950/50 dark:text-sky-200",
  member: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
  guest: "bg-muted text-muted-foreground",
}

function isValidCommunityBoardCursor(value: unknown): value is { before: number; beforeId: string } {
  if (!value || typeof value !== "object") return false
  const cursor = value as { before?: unknown; beforeId?: unknown }
  return Number.isSafeInteger(cursor.before) && Number(cursor.before) > 0
    && typeof cursor.beforeId === "string" && /^[a-zA-Z0-9_-]{1,180}$/.test(cursor.beforeId)
}

const HUB_TABS: { id: CommunityHubTab; label: string; icon: React.ReactNode; board?: boolean }[] = [
  { id: "board", label: "Posts", icon: <Hash size={15} />, board: true },
  { id: "chat", label: "Chat", icon: <MessageSquare size={15} /> },
  { id: "members", label: "Members", icon: <Users size={15} /> },
  { id: "announcements", label: "Announcements", icon: <Megaphone size={15} />, board: true },
  { id: "discussion", label: "Discussion", icon: <Pin size={15} />, board: true },
  { id: "events", label: "Events", icon: <Calendar size={15} />, board: true },
  { id: "resources", label: "Resources", icon: <Pin size={15} /> },
  { id: "about", label: "About", icon: <Shield size={15} /> },
  { id: "mod", label: "Manage", icon: <Settings2 size={15} /> },
]

const PRIMARY_HUB_TAB_IDS: CommunityHubTab[] = ["board", "chat", "members", "about"]

const DEFAULT_RULES = [
  "Be respectful — no harassment or hate.",
  "Stay on topic for this community.",
  "No spam, scams, or misleading promotions.",
  "Protect privacy — don’t share others’ personal data.",
]

export function PremiumCommunityHub({
  community,
  onBack,
  onOpenChat,
  onJoin,
  onAcceptInvitation,
  onDeclineInvitation,
  onLeave,
  onMute,
  onPost,
  onReplyToPost,
  onCreateAnnouncement,
  onPinPost,
  onUnpinPost,
  onHidePost,
  onUnhidePost,
  onTransitionLifecycle,
  onReportCommunity,
  onCreateEvent,
  onCreateResource,
  onManageAnnouncement,
  onManageEvent,
  onManageResource,
  onCreatePoll,
  onVotePoll,
  pollsLoading = false,
  pollsUnavailable = false,
  onRsvp,
  onSetRsvp,
  onApproveRequest,
  onRejectRequest,
  onDeclineRequest,
  onInviteMember,
  onSetRole,
  onRemoveMember,
  pendingJoinRequests = [],
  inviteCandidates = [],
  announcements = [],
  polls = [],
  events = [],
  cancelledEvents = [],
  boardPosts = [],
  memberPreview = [],
  canChat = false,
  role,
}: {
  community: CommunitySummary
  onBack: () => void
  onOpenChat?: () => void
  onJoin?: () => void
  onAcceptInvitation?: () => Promise<boolean>
  onDeclineInvitation?: () => Promise<boolean>
  onLeave?: () => void
  onMute?: () => void | Promise<void>
  onPost?: (body: string, kind?: "text" | "question" | "resource") => Promise<boolean>
  onReplyToPost?: (postId: string, body: string) => void
  onReactToPost?: (postId: string) => void
  onCreateAnnouncement?: (input: { title: string; content: string }) => Promise<boolean> | boolean
  onPinPost?: (postId: string) => void
  onUnpinPost?: (postId: string) => void
  onHidePost?: (postId: string) => void
  onUnhidePost?: (postId: string) => void
  onTransitionLifecycle?: (next: "draft" | "discoverable" | "active" | "quiet" | "archived") => void
  onReportCommunity?: (input: {
    targetType: "community" | "post" | "member"
    targetId: string
    reason: "spam" | "harassment" | "hate" | "misinformation" | "impersonation" | "safety" | "other"
  }) => void
  onCreateEvent?: (input: { title: string; description: string; startsAt: number; endsAt: number; location?: string; virtualLink?: string; category?: "meeting" | "social" | "workshop" | "discussion" | "celebration" }) => Promise<boolean> | boolean
  onCreateResource?: (input: { title: string; description: string; type: "document" | "link" | "guide" | "template" | "media"; url?: string; content?: string }) => Promise<boolean>
  onManageAnnouncement?: (announcementId: string, action: "update" | "delete" | "pin" | "unpin", input?: { title: string; content: string; type: "info" | "important" | "celebration" | "maintenance" }) => Promise<boolean>
  onManageEvent?: (eventId: string, action: "cancel" | "restore") => Promise<boolean>
  onManageResource?: (resourceId: string, action: "delete" | "pin" | "unpin") => Promise<boolean>
  onCreatePoll?: (input: { question: string; options: string[]; closesAt: number }) => Promise<boolean>
  onVotePoll?: (pollId: string, optionId: string) => Promise<boolean>
  pollsLoading?: boolean
  pollsUnavailable?: boolean
  onRsvp?: (eventId: string, attending: boolean) => Promise<boolean> | boolean
  onSetRsvp?: (eventId: string, status: "going" | "maybe" | "declined") => Promise<boolean> | boolean
  onApproveRequest?: (userId: string) => void
  onRejectRequest?: (userId: string) => void
  onDeclineRequest?: (userId: string) => void
  onInviteMember?: (userId: string) => void
  onSetRole?: (userId: string, role: "admin" | "moderator" | "member") => void
  onRemoveMember?: (userId: string) => void
  pendingJoinRequests?: string[]
  inviteCandidates?: { id: string; name: string; photo?: string }[]
  announcements?: Announcement[]
  polls?: Poll[]
  events?: ScheduledEvent[] | any[]
  cancelledEvents?: ScheduledEvent[] | any[]
  boardPosts?: any[]
  memberPreview?: { id: string; name: string; photo?: string; role?: string }[]
  canChat?: boolean
  role?: string
}) {
  const [welcomeTick, setWelcomeTick] = useState<number>(0)
  const [tab, setTab] = useState<CommunityHubTab>(community.isJoined ? "board" : "about")
  const [moreTabsOpen, setMoreTabsOpen] = useState(false)
  const moreTabsRef = useRef<HTMLDivElement>(null)
  const moreTabsButtonRef = useRef<HTMLButtonElement>(null)
  const [showJoinConfirm, setShowJoinConfirm] = useState(false)
  const [invitationBusy, setInvitationBusy] = useState(false)

  useEffect(() => {
    if (!moreTabsOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !moreTabsRef.current?.contains(event.target)) setMoreTabsOpen(false)
    }
    window.addEventListener("pointerdown", onPointerDown, true)
    return () => window.removeEventListener("pointerdown", onPointerDown, true)
  }, [moreTabsOpen])

  useEffect(() => {
    return onCloseTransientUI(() => { setShowJoinConfirm(false); setMoreTabsOpen(false) })
  }, [])
  const [muteBusy, setMuteBusy] = useState(false)
  const [chatState, setChatState] = useState<{ enabled: boolean; privacy: "members" | "approval"; chatMember: boolean; requestStatus?: string | null; owner: boolean } | null>(null)
  const [chatBusy, setChatBusy] = useState(false)
  const [chatStateStatus, setChatStateStatus] = useState<"loading" | "ready" | "unavailable">("loading")
  const chatStateRequestRef = useRef(0)
  const loadChatState = useCallback(async () => {
    const requestId = ++chatStateRequestRef.current
    // Never keep a previous positive membership snapshot while a fresh check is pending.
    setChatState(null)
    setChatStateStatus("loading")
    try {
      const r = await fetch(`/api/communities/${encodeURIComponent(community.id)}/chat`, { credentials: "include", cache: "no-store" })
      const d = await r.json().catch(() => null)
      if (requestId !== chatStateRequestRef.current) return
      if (r.ok && d?.ok) {
        setChatState({ enabled: !!d.enabled, privacy: d.privacy === "approval" ? "approval" : "members", chatMember: !!d.chatMember, requestStatus: d.requestStatus || null, owner: !!d.owner })
        setChatStateStatus("ready")
      } else {
        setChatState(null)
        setChatStateStatus("unavailable")
      }
    } catch {
      if (requestId === chatStateRequestRef.current) { setChatState(null); setChatStateStatus("unavailable") }
    }
  }, [community.id])
  useEffect(() => {
    void loadChatState()
    return () => { chatStateRequestRef.current += 1 }
  }, [community.id, community.isJoined, loadChatState])
  const runChatAction = async (action: "create" | "join", privacy?: "members" | "approval") => {
    if (chatBusy) return
    setChatBusy(true)
    try {
      const r = await fetch(`/api/communities/${encodeURIComponent(community.id)}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, privacy }), cache: "no-store" })
      const d = await r.json().catch(() => null)
      if (!r.ok || !d?.ok) throw new Error(d?.error || "Chat unavailable")
      await loadChatState()
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: d.status === "pending" ? "Chat join request sent" : action === "create" ? "Community chat created" : "You joined community chat", type: "success" } }))
    } catch (error) {
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: error instanceof Error ? error.message : "Chat unavailable", type: "error" } }))
    } finally { setChatBusy(false) }
  }
  const [slowMode, setSlowMode] = useState(false)
  const [composeBody, setComposeBody] = useState("")
  const [boardPostBusy, setBoardPostBusy] = useState(false)
  const [boardPostError, setBoardPostError] = useState(false)
  const [discussionBusy, setDiscussionBusy] = useState(false)
  const [discussionError, setDiscussionError] = useState(false)
  const [announceBusy, setAnnounceBusy] = useState(false)
  const [announceError, setAnnounceError] = useState(false)
  const [eventError, setEventError] = useState(false)
  const [resourceError, setResourceError] = useState(false)
  const [boardSort, setBoardSort] = useState<"new" | "hot" | "top">("new")
  const [boardFilter, setBoardFilter] = useState<"all" | "mine">("all")
  const [boardQuery, setBoardQuery] = useState("")
  const [boardRefreshing, setBoardRefreshing] = useState(false)
  const [canonicalBoardPosts, setCanonicalBoardPosts] = useState<Partial<Post>[]>([])
  const [canonicalBoardNextCursor, setCanonicalBoardNextCursor] = useState<{ before: number; beforeId: string } | null>(null)
  const [canonicalBoardLoadingMore, setCanonicalBoardLoadingMore] = useState(false)
  const [canonicalBoardStatus, setCanonicalBoardStatus] = useState<"loading" | "ready" | "unavailable">("loading")
  const canonicalBoardRequestRef = useRef(0)
  const hasCanonicalBoardSnapshotRef = useRef(false)
  const canonicalBoardCommunityRef = useRef(community.id)
  const loadCanonicalBoardPosts = useCallback(async () => {
    const requestId = ++canonicalBoardRequestRef.current
    setCanonicalBoardLoadingMore(false)
    setCanonicalBoardNextCursor(null)
    if (!hasCanonicalBoardSnapshotRef.current) setCanonicalBoardStatus("loading")
    try {
      const result = await socialListCommunityPosts(community.id, 60)
      if (requestId !== canonicalBoardRequestRef.current) return
      if (result.ok && result.durable) {
        setCanonicalBoardPosts(result.posts)
        setCanonicalBoardNextCursor(isValidCommunityBoardCursor(result.nextCursor) ? result.nextCursor : null)
        hasCanonicalBoardSnapshotRef.current = true
        setCanonicalBoardStatus("ready")
      } else {
        // Preserve the last known-good durable snapshot during transient failures.
        setCanonicalBoardStatus("unavailable")
      }
    } catch {
      if (requestId === canonicalBoardRequestRef.current) setCanonicalBoardStatus("unavailable")
    }
  }, [community.id])
  const loadMoreCanonicalBoardPosts = useCallback(async () => {
    const cursor = canonicalBoardNextCursor
    if (!isValidCommunityBoardCursor(cursor) || canonicalBoardLoadingMore) return
    const requestId = ++canonicalBoardRequestRef.current
    setCanonicalBoardLoadingMore(true)
    try {
      const result = await socialListCommunityPosts(community.id, 60, cursor)
      if (requestId !== canonicalBoardRequestRef.current) return
      if (!result.ok || !result.durable) {
        setCanonicalBoardStatus("unavailable")
        return
      }
      setCanonicalBoardPosts((current) => {
        const byId = new Map(current.map((post) => [String(post.id || ""), post]))
        for (const post of result.posts) {
          const id = String(post.id || "")
          if (id) byId.set(id, { ...(byId.get(id) || {}), ...post })
        }
        return Array.from(byId.values())
      })
      const nextCursor = isValidCommunityBoardCursor(result.nextCursor) ? result.nextCursor : null
      const cursorAdvanced = Boolean(nextCursor && isStrictlyOlderFeedCursor(nextCursor, cursor))
      setCanonicalBoardNextCursor(cursorAdvanced ? nextCursor : null)
      setCanonicalBoardStatus("ready")
    } catch {
      if (requestId === canonicalBoardRequestRef.current) setCanonicalBoardStatus("unavailable")
    } finally {
      if (requestId === canonicalBoardRequestRef.current) setCanonicalBoardLoadingMore(false)
    }
  }, [community.id, canonicalBoardNextCursor, canonicalBoardLoadingMore])
  useEffect(() => {
    if (canonicalBoardCommunityRef.current !== community.id) {
      canonicalBoardCommunityRef.current = community.id
      hasCanonicalBoardSnapshotRef.current = false
      setCanonicalBoardPosts([])
      setCanonicalBoardNextCursor(null)
      setCanonicalBoardLoadingMore(false)
      setCanonicalBoardStatus("loading")
    }
    void loadCanonicalBoardPosts()
    const refresh = (event: Event) => {
      const detail = (event as CustomEvent<{ communityId?: string; skipCanonicalReload?: boolean }>).detail
      if (detail?.skipCanonicalReload) return
      if (!detail?.communityId || detail.communityId === community.id) void loadCanonicalBoardPosts()
    }
    window.addEventListener("ghc:community-refresh", refresh)
    // Cross-device board reconciliation: poll only while this community is visible
    // and the browser is online; preserve the last durable snapshot on failures.
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) {
        void loadCanonicalBoardPosts()
      }
    }, 20_000)
    const onVisible = () => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) {
        void loadCanonicalBoardPosts()
      }
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("online", onVisible)
    return () => {
      canonicalBoardRequestRef.current += 1
      window.clearInterval(poll)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("online", onVisible)
      window.removeEventListener("ghc:community-refresh", refresh)
    }
  }, [community.id, loadCanonicalBoardPosts])
  const renderedBoardPosts = useMemo(() => {
    const byId = new Map<string, any>()
    for (const post of boardPosts || []) {
      const id = String(post?.id || "")
      if (id) byId.set(id, post)
    }
    for (const post of canonicalBoardPosts) {
      const id = String(post.id || "")
      if (id) byId.set(id, { ...(byId.get(id) || {}), ...post, body: post.content || "", durable: true })
    }
    return Array.from(byId.values())
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      .slice(0, 100)
  }, [boardPosts, canonicalBoardPosts])
  const viewerId = IdentityService.getCurrentUserId() || ""
  const visibleBoardPosts = useMemo(() => {
    const query = boardQuery.trim().toLocaleLowerCase().slice(0, 120)
    const filtered = renderedBoardPosts
      .filter((post: any) => !post.hidden)
      .filter((post: any) => boardFilter === "all" || (Boolean(viewerId) && String(post.authorId || "") === String(viewerId)))
      .filter((post: any) => !query || String(post.body || post.content || post.excerpt || "").toLocaleLowerCase().includes(query)
        || String(post.authorName || post.author || "").toLocaleLowerCase().includes(query))
    return sortCommunityBoardPosts(filtered, boardSort)
  }, [boardFilter, boardQuery, boardSort, renderedBoardPosts, viewerId])

  // Members-policy chat access is synchronized from active Community membership by RUN616.
  // Approval-policy access remains owner-reviewed; the server chatMember snapshot is authoritative.
  const effectiveCanChat = !!community.isJoined && !!canChat && !!chatState?.enabled && !!chatState?.chatMember

  const upcoming = useMemo(() => getUpcomingEvents(events).slice(0, 5), [events])
  const activePolls = useMemo(() => getActivePolls(polls).slice(0, 3), [polls])
  const visiblePolls = useMemo(
    () => [...polls].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).slice(0, 10),
    [polls],
  )
  const sortedAnnouncements = useMemo(
    () => [...announcements]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)),
    [announcements],
  )
  const pinnedAnnouncements = sortedAnnouncements.filter((a) => a.pinned).slice(0, 3)
  const rules = (community.rules && community.rules.length > 0 ? community.rules : DEFAULT_RULES).slice(0, 8)
  const tags = community.tags?.length
    ? community.tags
    : [community.category, community.region].filter(Boolean) as string[]
  const ghcSession = useGHC() as any
  const roleIdentityKey = String(ghcSession.profile?.id || IdentityService.getCurrentUserId() || "")
  const [verifiedCommunityRole, setVerifiedCommunityRole] = useState<string | null>(null)
  const roleCheckRequestRef = useRef(0)
  useEffect(() => {
    const requestId = ++roleCheckRequestRef.current
    setVerifiedCommunityRole(null)
    let active = true
    const controller = new AbortController()
    if (!roleIdentityKey) {
      setVerifiedCommunityRole("guest")
      return () => { active = false; controller.abort(); roleCheckRequestRef.current += 1 }
    }
    void fetch(`/api/communities/${encodeURIComponent(community.id)}/roles`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!active || requestId !== roleCheckRequestRef.current) return
        if (response.ok && payload?.ok === true && payload?.durable === true && ["owner", "admin", "moderator", "member", "guest"].includes(payload.role)) {
          setVerifiedCommunityRole(payload.role)
        } else {
          setVerifiedCommunityRole("guest")
        }
      })
      .catch(() => {
        if (active && requestId === roleCheckRequestRef.current) setVerifiedCommunityRole("guest")
      })
    return () => { active = false; controller.abort(); roleCheckRequestRef.current += 1 }
  }, [community.id, roleIdentityKey])
  // A locally cached role is display-only. Moderator controls require a fresh,
  // authenticated server decision; unavailable role checks fail closed.
  const isMod = verifiedCommunityRole === "owner" || verifiedCommunityRole === "admin" || verifiedCommunityRole === "moderator"
  const meId = IdentityService.getCurrentUserId()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteBusy, setInviteBusy] = useState<string | null>(null)
  const [announceOpen, setAnnounceOpen] = useState(false)
  const [announceTitle, setAnnounceTitle] = useState("")
  const [announceBody, setAnnounceBody] = useState("")
  const [eventComposerOpen, setEventComposerOpen] = useState(false)
  const [eventBusy, setEventBusy] = useState(false)
  const [eventTitle, setEventTitle] = useState("")
  const [eventDescription, setEventDescription] = useState("")
  const [eventStart, setEventStart] = useState("")
  const [eventEnd, setEventEnd] = useState("")
  const [eventLocation, setEventLocation] = useState("")
  const [eventVirtualLink, setEventVirtualLink] = useState("")
  const [eventCategory, setEventCategory] = useState<"meeting" | "social" | "workshop" | "discussion" | "celebration">("meeting")
  const [resourceComposerOpen, setResourceComposerOpen] = useState(false)
  const [resourceBusy, setResourceBusy] = useState(false)
  const [resourceTitle, setResourceTitle] = useState("")
  const [resourceDescription, setResourceDescription] = useState("")
  const [resourceType, setResourceType] = useState<"document" | "link" | "guide" | "template" | "media">("link")
  const [resourceUrl, setResourceUrl] = useState("")
  const [resourceContent, setResourceContent] = useState("")
  const [pollComposerOpen, setPollComposerOpen] = useState(false)
  const [pollBusy, setPollBusy] = useState(false)
  const [pollCreateError, setPollCreateError] = useState(false)
  const [pollQuestion, setPollQuestion] = useState("")
  const [pollOptionDrafts, setPollOptionDrafts] = useState(["", ""])
  const [pollDurationDays, setPollDurationDays] = useState("7")
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({})
  const [safetyTick, setSafetyTick] = useState<number>(0)
  const [reportActionBusy, setReportActionBusy] = useState<string | null>(null)
  const [serverGovernanceLog, setServerGovernanceLog] = useState<any[] | null>(null)
  const [serverGovernanceReports, setServerGovernanceReports] = useState<any[] | null>(null)
  const [serverBannedMembers, setServerBannedMembers] = useState<any[] | null>(null)
  const [serverMemberDirectory, setServerMemberDirectory] = useState<Array<{ id: string; name: string; photo?: string; role?: string }>>([])
  const [memberDirectoryLoading, setMemberDirectoryLoading] = useState(false)
  const [memberDirectoryUnavailable, setMemberDirectoryUnavailable] = useState(false)
  const [memberDirectoryHasMore, setMemberDirectoryHasMore] = useState(false)
  const memberDirectoryServerOffsetRef = useRef(0)
  const memberDirectoryLoadingRef = useRef(false)
  const memberDirectoryRequestRef = useRef(0)
  const memberDirectoryAbortRef = useRef<AbortController | null>(null)

  const loadMemberDirectory = useCallback(async (append = false) => {
    if (memberDirectoryLoadingRef.current) return
    memberDirectoryLoadingRef.current = true
    const requestId = ++memberDirectoryRequestRef.current
    const requestedCommunityId = community.id
    memberDirectoryAbortRef.current?.abort()
    const controller = new AbortController()
    memberDirectoryAbortRef.current = controller
    setMemberDirectoryLoading(true)
    try {
      const offset = append ? memberDirectoryServerOffsetRef.current : 0
      const response = await fetch(`/api/communities/${encodeURIComponent(requestedCommunityId)}/members?limit=50&offset=${offset}`, { credentials: "include", cache: "no-store", signal: controller.signal })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.ok || payload.durable !== true || !Array.isArray(payload.members)) throw new Error("DIRECTORY_UNAVAILABLE")
      const receivedCount = payload.members.length
      const seen = new Set<string>()
      const rows = payload.members.flatMap((row: any) => {
        const id = typeof row?.id === "string" ? row.id.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 180) : ""
        if (!id || seen.has(id)) return []
        seen.add(id)
        let photo: string | undefined
        if (typeof row.photo === "string" && row.photo.length <= 2048 && !/[\\\u0000-\u001f\u007f\s]/.test(row.photo)) {
          if (row.photo.startsWith("/") && !row.photo.startsWith("//")) photo = row.photo
          else {
            try {
              const parsedPhoto = new URL(row.photo)
              if (parsedPhoto.protocol === "https:" && !parsedPhoto.username && !parsedPhoto.password) photo = parsedPhoto.toString()
            } catch { /* invalid profile photo */ }
          }
        }
        const name = typeof row.name === "string" ? row.name.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) : ""
        const rawRole = typeof row.role === "string" ? row.role.toLowerCase() : "member"
        const role = ["owner", "admin", "moderator", "member"].includes(rawRole) ? rawRole : "member"
        return [{ id, name: name || "GreenHaven member", photo, role }]
      }).slice(0, 50)
      if (controller.signal.aborted || requestId !== memberDirectoryRequestRef.current || requestedCommunityId !== community.id) return
      setServerMemberDirectory((current) => {
        let next = rows
        if (append) {
          const byId = new Map<string, (typeof rows)[number]>(current.map((row) => [row.id, row] as const))
          for (const row of rows) byId.set(row.id, row)
          next = [...byId.values()].slice(0, 5000)
        }
        return next
      })
      memberDirectoryServerOffsetRef.current = offset + receivedCount
      setMemberDirectoryHasMore(payload.hasMore === true && receivedCount > 0)
      setMemberDirectoryUnavailable(false)
    } catch {
      if (!controller.signal.aborted && requestId === memberDirectoryRequestRef.current && requestedCommunityId === community.id) setMemberDirectoryUnavailable(true)
    } finally {
      if (requestId === memberDirectoryRequestRef.current) {
        memberDirectoryLoadingRef.current = false
        setMemberDirectoryLoading(false)
        if (memberDirectoryAbortRef.current === controller) memberDirectoryAbortRef.current = null
      }
    }
  }, [community.id])

  useEffect(() => {
    if (tab !== "members") return
    memberDirectoryAbortRef.current?.abort()
    memberDirectoryRequestRef.current += 1
    memberDirectoryLoadingRef.current = false
    memberDirectoryServerOffsetRef.current = 0
    setServerMemberDirectory([])
    setMemberDirectoryHasMore(false)
    void loadMemberDirectory(false)
    return () => {
      memberDirectoryRequestRef.current += 1
      memberDirectoryAbortRef.current?.abort()
      memberDirectoryAbortRef.current = null
      memberDirectoryLoadingRef.current = false
    }
  }, [tab, community.id, loadMemberDirectory])

  useEffect(() => {
    if (!isMod) {
      setServerGovernanceLog(null)
      setServerGovernanceReports(null)
      setServerBannedMembers(null)
      return
    }
    let active = true
    const controller = new AbortController()
    const loadGovernance = async () => {
      try {
        const [logResponse, reportResponse, platformResponse] = await Promise.all([
          fetch(`/api/governance/moderation-log?communityId=${encodeURIComponent(community.id)}`, { cache: "no-store", credentials: "include", signal: controller.signal }),
          fetch(`/api/governance/reports?communityId=${encodeURIComponent(community.id)}`, { cache: "no-store", credentials: "include", signal: controller.signal }),
          fetch(`/api/communities/${encodeURIComponent(community.id)}/platform?view=moderation`, { cache: "no-store", credentials: "include", signal: controller.signal }),
        ])
        const [logPayload, reportPayload, platformPayload] = await Promise.all([
          logResponse.json().catch(() => null), reportResponse.json().catch(() => null), platformResponse.json().catch(() => null),
        ])
        if (!active) return
        if (logResponse.ok && logPayload?.ok && logPayload?.durable && Array.isArray(logPayload.entries)) {
          setServerGovernanceLog(logPayload.entries.map((row: any) => ({
            id: String(row.id), communityId: String(row.community_id), actorId: String(row.actor_id),
            action: row.action, targetType: row.target_type, targetId: String(row.target_id),
            metadata: row.metadata || {}, createdAt: Date.parse(String(row.created_at)) || Date.now(),
          })))
        }
        if (reportResponse.ok && reportPayload?.ok && reportPayload?.durable && Array.isArray(reportPayload.reports)) {
          setServerGovernanceReports(reportPayload.reports.map((row: any) => ({
            id: String(row.id), communityId: String(row.community_id), reporterId: String(row.reporter_id),
            targetType: row.target_type, targetId: String(row.target_id), reason: row.reason,
            note: row.note || "", status: row.status, resolutionNote: row.resolution_note || "",
            resolvedBy: row.resolved_by || null, resolvedAt: row.resolved_at ? Date.parse(String(row.resolved_at)) : null,
            createdAt: Date.parse(String(row.created_at)) || Date.now(),
          })))
        }
        const platformModeration = platformPayload?.moderation
        if (platformResponse.ok && platformPayload?.ok === true && platformPayload?.durable === true && platformModeration?.ok === true) {
          if (!reportResponse.ok && Array.isArray(platformModeration.reports)) {
            setServerGovernanceReports(platformModeration.reports.map((row: any) => ({
              id: String(row.id), communityId: community.id, reporterId: String(row.reporterId || ""),
              targetType: row.targetType, targetId: String(row.targetId), reason: row.reason,
              note: row.note || "", status: row.status, resolutionNote: row.resolutionNote || "",
              resolvedBy: null, resolvedAt: null, createdAt: Number(row.createdAt) || Date.now(),
            })))
          }
          if (!logResponse.ok && Array.isArray(platformModeration.actions)) {
            setServerGovernanceLog(platformModeration.actions.map((row: any) => ({
              id: String(row.id), communityId: community.id, actorId: String(row.actorId || ""),
              action: row.action, targetType: row.targetType, targetId: String(row.targetId),
              metadata: row.metadata || {}, createdAt: Number(row.createdAt) || Date.now(),
            })))
          }
          if (Array.isArray(platformModeration.bannedMembers)) setServerBannedMembers(platformModeration.bannedMembers)
        }
      } catch { /* session snapshot remains visible; server failures are not reported as durable */ }
    }
    void loadGovernance()
    return () => { active = false; controller.abort() }
  }, [community.id, isMod, safetyTick])

  const updateReportStatus = async (reportId: string, status: "reviewing" | "resolved" | "dismissed") => {
    if (reportActionBusy) return
    setReportActionBusy(reportId)
    try {
      const persisted = await resolveCommunityReport(community.id, reportId, status, meId || undefined)
      if (!persisted) throw new Error("MODERATION_PERSISTENCE_UNAVAILABLE")
      setSafetyTick((tick) => tick + 1)
      window.dispatchEvent(new CustomEvent("ghc:toast", {
        detail: { message: status === "reviewing" ? "Report moved to review" : status === "resolved" ? "Report resolved" : "Report dismissed", type: "success" },
      }))
    } catch {
      window.dispatchEvent(new CustomEvent("ghc:toast", {
        detail: { message: "Could not save this moderation decision. The report remains unchanged.", type: "error" },
      }))
    } finally {
      setReportActionBusy(null)
    }
  }

  const membersWithRoles = (() => {
    if (serverMemberDirectory.length > 0) return serverMemberDirectory
    // A local membership snapshot may identify the current viewer only. Never
    // derive other people's display labels from opaque account IDs.
    return memberPreview
  })()

  const memberIdsForSuggestions = Array.isArray((community as { members?: string[] }).members)
    ? ((community as { members?: string[] }).members as string[])
    : membersWithRoles.map((m) => m.id)

  const lifecycle = resolveLifecycle((community as any).lifecycle)
  const governanceModel = buildGovernanceModel({
    communityId: community.id,
    role: verifiedCommunityRole || "guest",
    lifecycle,
  })
  const healthSnapshot = buildHealthSnapshot({
    communityId: community.id,
    lifecycle,
    memberCount: community.memberCount || membersWithRoles.length,
    boardPosts: boardPosts as any,
    events: events as any,
  })
  const moderationLog = isMod ? (serverGovernanceLog ?? listModerationLog(community.id)) : []
  const allReports = isMod ? (serverGovernanceReports ?? listCommunityReports(community.id)) : []
  const openReports = allReports.filter((r) => r.status === "open" || r.status === "reviewing")
  const adminHealth = isMod
    ? buildAdminHealthAnalytics({
        communityId: community.id,
        lifecycle,
        memberCount: community.memberCount || membersWithRoles.length,
        boardPosts: boardPosts as any,
        events: events as any,
        resourceCount: Array.isArray((community as any).resources) ? (community as any).resources.length : 0,
      })
    : null


  const refreshBoard = async () => {
    if (boardRefreshing) return
    setBoardRefreshing(true)
    try {
      await loadCanonicalBoardPosts()
      // Parent owns the broader community snapshot; skip a duplicate canonical
      // fetch in this hub while still refreshing membership and board metadata.
      window.dispatchEvent(new CustomEvent("ghc:community-refresh", {
        detail: { communityId: community.id, skipCanonicalReload: true, skipHubRemount: true },
      }))
    } finally {
      setBoardRefreshing(false)
    }
  }


  const lifecycleSuggestion = suggestLifecycleTransition({
    lifecycle,
    daysSinceLastActivity: adminHealth?.daysSinceLastActivity ?? null,
    memberCount: community.memberCount || membersWithRoles.length,
    discussionCount: adminHealth?.discussionCount ?? (Array.isArray(boardPosts) ? boardPosts.filter((p: any) => !p.hidden).length : 0),
    openReportCount: openReports.length,
    grade: adminHealth?.grade,
  })
  void safetyTick

  const activityDigest = buildCommunityActivityDigest({
    communityId: community.id,
    communityName: community.name,
    boardPosts: (boardPosts as any[])?.filter((p: any) => !p.hidden),
    announcements: announcements as any,
    events: events as any,
    activities: (community as any).activities,
    resources: (community as any).resources,
  })

  const participationHub = buildCommunityParticipationHub({
    communityId: community.id,
    events: events as any[],
    resources: (community as any).resources,
    boardPosts: boardPosts as any[],
  })


  const communityOutcome = buildCommunityOutcome({
    isJoined: community.isJoined,
    boardUnread: community.boardUnread,
    chatUnread: community.chatUnread,
    activePolls,
    upcomingEvents: participationHub.upcomingEvents,
    boardPosts: boardPosts as any[],
    chatAvailable: effectiveCanChat,
  })

  const joinReasons = (() => {
    try {
      return loadLocalJoinReasons(viewerId, community.id) || []
    } catch {
      return []
    }
  })()
  const welcomeModel =
    community.isJoined && viewerId
      ? buildMemberWelcomeModel({
          userId: viewerId,
          communityId: community.id,
          communityName: community.name,
          welcomeMessage: community.welcomeMessage,
          rules,
          joinReasons,
        })
      : null
  // welcomeTick forces re-read of local checklist
  void welcomeTick


  const feedItems = buildCommunityFeed({
    communityId: community.id,
    boardPosts: boardPosts as any,
    announcements: announcements as any,
    events: events as any,
    activities: (community as any).activities,
    resources: (community as any).resources,
  })

  const peopleSuggestions = buildPeopleYouMayKnowInCommunity({
    viewerId: meId,
    communityId: community.id,
    memberIds: memberIdsForSuggestions,
    directory: (ghcSession.candidates || []).map((c: any) => ({
      id: c.id,
      name: c.name,
      photo: c.photo,
      interests: c.interests,
    })),
    friendIds: ghcSession.friends || [],
    followingIds: ghcSession.following || [],
    blockedUserIds: ghcSession.blockedUsers || [],
    viewerInterests: ghcSession.profile?.interests || [],
    limit: 6,
  })

  const requestJoin = () => {
    if (community.membershipState === "pending" || community.membershipState === "invited") return
    if (!community.isJoined) {
      setShowJoinConfirm(true)
      setTab("about")
      return
    }
    onJoin?.()
  }

  const confirmJoin = () => {
    setShowJoinConfirm(false)
    onJoin?.()
    // Always land on Board after join — Chat is an explicit tab
    setTab("board")
  }

  const rawCover = community.cover || community.photo || ""
  const [coverSrc, setCoverSrc] = useState(rawCover)
  useEffect(() => {
    let cancelled = false
    setCoverSrc(rawCover)
    if (!rawCover || rawCover.startsWith("data:") || rawCover.startsWith("blob:")) return
    void resolveDisplayUrl(rawCover)
      .then((u) => {
        if (!cancelled && u) setCoverSrc(u)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [rawCover])

  // When membership flips to joined (parent update), open Board not Chat
  useEffect(() => {
    if (community.isJoined) {
      setTab((t) => (t === "about" || t === "chat" ? "board" : t))
    }
  }, [community.isJoined])

  return (
    <div className="gh-world-community flex h-full min-h-0 flex-col bg-background text-foreground">
      {/* Cover + identity kit */}
      <header className="shrink-0 border-b border-border/50 bg-card">
        <div className="relative h-24 overflow-hidden bg-gradient-to-br from-[var(--gh-balance-from)] via-teal-700 to-[var(--gh-balance-to)] sm:h-36">
          {coverSrc ? (
            <>
              <LazyImage
                src={coverSrc}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-black/10" aria-hidden />
            </>
          ) : null}
          <div className="absolute inset-x-0 top-0 flex items-center gap-2 px-3 py-2">
            <button
              type="button"
              onClick={onBack}
              className="gh-hit-44 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm hover:bg-black/50"
              aria-label="Back to communities"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0 flex-1" />
            <button
              type="button"
              onClick={() => {
                const origin =
                  getPublicSiteOrigin()
                void shareText({
                  title: community.name || "GreenHaven Community",
                  message: `Join ${community.name || "this community"} on GreenHaven — board, events, and member chat.`,
                  url: `${origin}/`,
                }).then((r) => {
                  try {
                    if (r.ok && r.method === "clipboard") {
                      window.dispatchEvent(
                        new CustomEvent("ghc:toast", {
                          detail: { message: "Community link copied", type: "success" },
                        })
                      )
                    }
                  } catch {
                    /* */
                  }
                })
              }}
              className="gh-hit-44 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm hover:bg-black/50"
              aria-label="Share community"
            >
              <Share2 size={16} />
            </button>
            {verifiedCommunityRole && verifiedCommunityRole !== "guest" && (
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${ROLE_BADGE[verifiedCommunityRole] || ROLE_BADGE.member}`}>
                {verifiedCommunityRole}
              </span>
            )}
          </div>
          <div className="absolute bottom-2 left-3 right-3">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-white drop-shadow sm:text-2xl">{community.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs font-medium text-white/95">
              <span>{community.privacy === "public" ? "Public" : community.privacy === "request" ? "Approval required" : community.privacy === "invite" ? "Invite only" : "Private"}</span>
              <span>·</span>
              <span>{community.memberCount} {community.memberCount === 1 ? "member" : "members"}</span>
              {community.region && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin size={11} aria-hidden /> {community.region}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <CommunityMembershipHistory communityId={community.id} />

        <div className="flex min-h-10 items-center gap-2 px-3 py-1.5">
          <div className="min-w-0 flex-1">
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.slice(0, 4).map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          {community.isJoined ? (
            chatState?.chatMember ? (
              <button type="button" onClick={() => onOpenChat?.()} className="rounded-full bg-[var(--gh-green)] px-3 py-1.5 text-[11px] font-bold text-white">
                Open chat
              </button>
            ) : chatState?.owner && !chatState?.enabled ? (
              <button type="button" disabled={chatBusy} onClick={() => void runChatAction("create", "members")} className="rounded-full bg-[var(--gh-green)] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60">
                Create chat
              </button>
            ) : chatState?.enabled && chatState.privacy === "approval" ? (
              <button type="button" disabled={chatBusy || chatState.requestStatus === "pending"} onClick={() => void runChatAction("join")} className="rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-bold disabled:opacity-60">
                {chatState.requestStatus === "pending" ? "Chat requested" : "Request chat access"}
              </button>
            ) : chatState?.enabled ? (
              <span className="text-[10px] text-muted-foreground" role="status">Chat access syncing…</span>
            ) : null
          ) : community.membershipState === "pending" ? (
            <span className="rounded-full border border-amber-300/70 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100" role="status">
              Join request pending
            </span>
          ) : community.membershipState === "invited" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={invitationBusy || !onAcceptInvitation}
                onClick={async () => {
                  if (invitationBusy || !onAcceptInvitation) return
                  setInvitationBusy(true)
                  try { await onAcceptInvitation() } finally { setInvitationBusy(false) }
                }}
                className="min-h-10 rounded-full bg-primary px-3 py-2 text-[11px] font-bold text-primary-foreground disabled:opacity-60"
              >
                {invitationBusy ? "Working…" : "Accept invite"}
              </button>
              <button
                type="button"
                disabled={invitationBusy || !onDeclineInvitation}
                onClick={async () => {
                  if (invitationBusy || !onDeclineInvitation) return
                  setInvitationBusy(true)
                  try { await onDeclineInvitation() } finally { setInvitationBusy(false) }
                }}
                className="min-h-10 rounded-full border border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground disabled:opacity-60"
              >
                Decline
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={requestJoin}
              className="min-h-10 rounded-full bg-primary px-4 py-2 text-[12px] font-bold text-primary-foreground"
            >
              Join
            </button>
          )}
        </div>

        {/* Primary destinations stay visible; secondary destinations live in More. */}
        <div
          className="flex items-center gap-1.5 px-3 pb-2.5 pt-1.5"
          role="tablist"
          aria-label="Community spaces"
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
              e.preventDefault()
              const onMoreTab = e.target instanceof HTMLElement && Boolean(e.target.closest("[data-community-more-tab]"))
              const moreIndex = PRIMARY_HUB_TAB_IDS.length
              const activeIndex = onMoreTab || !PRIMARY_HUB_TAB_IDS.includes(tab) ? moreIndex : PRIMARY_HUB_TAB_IDS.indexOf(tab)
              const next = e.key === "Home" ? 0 : e.key === "End" ? moreIndex
                : e.key === "ArrowRight" ? (activeIndex + 1) % (moreIndex + 1)
                : (activeIndex - 1 + moreIndex + 1) % (moreIndex + 1)
              if (next === moreIndex) {
                setMoreTabsOpen(true)
                moreTabsButtonRef.current?.focus()
              } else {
                const nextId = PRIMARY_HUB_TAB_IDS[next]
                setTab(nextId)
                setMoreTabsOpen(false)
                e.currentTarget.querySelector<HTMLButtonElement>(`[data-community-tab="${nextId}"]`)?.focus()
              }
            }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overscroll-x-contain scrollbar-hide">
            {HUB_TABS.filter((item) => PRIMARY_HUB_TAB_IDS.includes(item.id)).map((item) => {
              const selected = tab === item.id
              const isChat = item.id === "chat"
              const unread = item.id === "board" ? Number(community.boardUnread || 0) : item.id === "chat" ? Number(community.chatUnread || 0) : 0
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  data-community-tab={item.id}
                  aria-selected={selected}
                  aria-label={`${item.label}${unread > 0 ? `, ${unread} unread` : ""}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => { setTab(item.id); setMoreTabsOpen(false) }}
                  className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 motion-reduce:transition-none motion-reduce:transform-none ${
                    selected ? (isChat ? "bg-[var(--gh-green)] text-white shadow-sm" : "bg-primary text-primary-foreground shadow-sm")
                    : isChat ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {unread > 0 ? <span className={`min-w-4 rounded-full px-1 text-center text-[10px] tabular-nums ${selected ? "bg-white/20 text-white" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"}`}>{unread > 99 ? "99+" : unread}</span> : null}
                </button>
              )
            })}
          </div>
          <div ref={moreTabsRef} className="relative shrink-0" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMoreTabsOpen(false) }} onKeyDown={(event) => { if (event.key === "Escape") { setMoreTabsOpen(false); moreTabsButtonRef.current?.focus() } }}>
            <button
              ref={moreTabsButtonRef}
              type="button"
              role="tab"
              aria-selected={!PRIMARY_HUB_TAB_IDS.includes(tab)}
              tabIndex={!PRIMARY_HUB_TAB_IDS.includes(tab) ? 0 : -1}
              data-community-more-tab="true"
              aria-haspopup="menu"
              aria-expanded={moreTabsOpen}
              aria-current={!PRIMARY_HUB_TAB_IDS.includes(tab) ? "page" : undefined}
              onClick={() => setMoreTabsOpen((open) => !open)}
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${!PRIMARY_HUB_TAB_IDS.includes(tab) ? "border-primary/30 bg-primary/10 text-primary" : "border-border/70 bg-card text-muted-foreground hover:bg-muted"}`}
            >
              <MoreHorizontal size={15} aria-hidden />
              More
              <ChevronDown size={13} aria-hidden />
            </button>
            {moreTabsOpen ? (
              <div role="menu" aria-label="More community sections" className="absolute right-0 top-full z-30 mt-2 w-52 rounded-2xl border border-border/70 bg-card p-1.5 shadow-xl">
                {HUB_TABS.filter((item) => !PRIMARY_HUB_TAB_IDS.includes(item.id) && (item.id !== "mod" || isMod)).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={tab === item.id ? "page" : undefined}
                    onClick={() => { setTab(item.id); setMoreTabsOpen(false); moreTabsButtonRef.current?.focus() }}
                    className={`flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold ${tab === item.id ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"}`}
                  >
                    {item.icon}
                    <span className="flex-1">{item.label}</span>
                    {item.id === "board" && Number(community.boardUnread || 0) > 0 ? <span>{community.boardUnread}</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div role="region" aria-label={`${community.name} community content`} tabIndex={0} className="gh-scroll-stable min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-2 scrollbar-hide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 [touch-action:pan-y]">
        {community.isJoined && ((community.boardUnread || 0) > 0 || (community.chatUnread || 0) > 0) ? (
          <div className="mb-3 rounded-xl border border-border/60 bg-muted/35 p-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-foreground">New activity in your community</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{Number(community.boardUnread || 0) > 0 ? `${community.boardUnread} new board updates` : `${community.chatUnread} unread chat messages`}</p>
              </div>
              <button type="button" onClick={() => {
                if (Number(community.boardUnread || 0) > 0) setTab("board")
                else if (effectiveCanChat) onOpenChat?.()
                else setTab("chat")
              }} className="min-h-10 shrink-0 rounded-full bg-[var(--gh-green)] px-3 text-[10px] font-bold text-white">
                {Number(community.boardUnread || 0) > 0 ? "View posts" : effectiveCanChat ? "Open chat" : "View chat"}
              </button>
            </div>
          </div>
        ) : null}
        {/* Join with eyes open */}
        {showJoinConfirm && !community.isJoined && (
          <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 dark:border-amber-900 dark:bg-amber-950/40">
            <p className="text-xs font-bold text-amber-950 dark:text-amber-100">Join with eyes open</p>
            <p className="mt-1 text-[11px] text-amber-900/90 dark:text-amber-100/80">
              {community.memberCount} {community.memberCount === 1 ? "member" : "members"} · {community.privacy} · Review rules below before joining.
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-amber-950/90 dark:text-amber-50/90">
              {rules.slice(0, 4).map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ol>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={confirmJoin}
                className="rounded-full bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground"
              >
                Agree & join
              </button>
              <button
                type="button"
                onClick={() => setShowJoinConfirm(false)}
                className="rounded-full border border-border bg-card px-4 py-2 text-[11px] font-bold"
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {tab === "board" && (
          <div className="space-y-4">
            <CommunityOutcomeCard
              outcome={communityOutcome}
              onAction={() => {
                if (communityOutcome.kind === "event") setTab("events")
                else if (communityOutcome.kind === "chat" && effectiveCanChat) onOpenChat?.()
                else if (communityOutcome.kind === "explore" && !community.isJoined) setTab("about")
                else setTab("board")
              }}
            />
            {/* Participation strip — events & knowledge without leaving Board */}
            {(participationHub.nextEvent || participationHub.resources.length > 0) && (
              <div className="grid gap-2 sm:grid-cols-2">
                {participationHub.nextEvent ? (
                  <button
                    type="button"
                    onClick={() => setTab("events")}
                    className="rounded-2xl border border-border bg-card p-3 text-left transition hover:border-emerald-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Next up
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold text-foreground line-clamp-1">
                      {participationHub.nextEvent.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatEventWhen(participationHub.nextEvent.startsAt)}
                      {participationHub.nextEvent.attendeeCount
                        ? ` · ${participationHub.nextEvent.attendeeCount} attending`
                        : ""}
                    </p>
                  </button>
                ) : null}
                {participationHub.resources.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setTab("about")}
                    className="rounded-2xl border border-border bg-card p-3 text-left transition hover:border-emerald-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      Knowledge hub
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold text-foreground">
                      {participationHub.resourceCount} pinned resource{participationHub.resourceCount === 1 ? "" : "s"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                      {participationHub.resources[0]?.title}
                    </p>
                  </button>
                ) : null}
              </div>
            )}

            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <p className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-100">Board ≠ Chat</p>
              <p className="mt-0.5 text-[11px] text-emerald-800/85 dark:text-emerald-200/80">
                <strong>Board</strong> holds announcements, discussion, polls and events.{" "}
                <strong>Chat</strong> is realtime member conversation — a tool inside this place, not the whole community.
              </p>
            </div>

            
        {welcomeModel?.showWelcome ? (
          <div className="px-3 pt-3">
            <CommunityMemberWelcome
              model={welcomeModel}
              onDismiss={() => {
                markWelcomeComplete(viewerId, community.id)
                setWelcomeTick((t) => t + 1)
              }}
              onChecklistStep={(step: OnboardingStepId) => {
                markChecklistStep(viewerId, community.id, step)
                setWelcomeTick((t) => t + 1)
              }}
              onOpenMembers={() => setTab("members")}
              onOpenBoard={() => setTab("board")}
              onOpenEvents={() => setTab("events")}
            />
          </div>
        ) : null}

        {community.welcomeMessage && (
              <div className="rounded-2xl border border-border bg-card p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Pinned welcome</p>
                <p className="mt-1 text-sm text-foreground">
                  {community.welcomeMessage ||
                    `Welcome to ${community.name} — introduce yourself and read the rules.`}
                </p>
                <div className="mt-2 rounded-xl bg-background/80 px-2.5 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Rules</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
                    {rules.slice(0, 4).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {community.isJoined && onPost && (
              <div className="rounded-2xl border border-border bg-card p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Post to board</p>
                {boardPostError ? <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">The post was not confirmed as published. Your draft is still here.</p> : null}
                <textarea aria-label="Share an update, question, or resource…"
                  value={composeBody}
                  maxLength={10000}
                  onChange={(e) => { setComposeBody(e.target.value); setBoardPostError(false) }}
                  placeholder="Share an update, question, or resource…"
                  rows={3}
                  className="mt-2 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-emerald-400"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={boardPostBusy || !onPost}
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent("ghc:open-compose", { detail: { mode: "post", text: composeBody, communityId: community.id, communityName: community.name } }))
                      setComposeBody("")
                    }}
                    className="min-h-9 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/30 dark:text-emerald-200"
                  >
                    Add media & open full composer
                  </button>
                  {(["Intro yourself", "Ask a question", "Share a resource"] as const).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={boardPostBusy}
                      onClick={() => setComposeBody((b) => b || prompt + ": ")}
                      className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={!composeBody.trim() || boardPostBusy || !onPost}
                    onClick={async () => {
                      if (!onPost || boardPostBusy) return
                      const body = composeBody.trim()
                      if (!body) return
                      setBoardPostBusy(true)
                      setBoardPostError(false)
                      try {
                        const posted = await onPost(body, "text")
                        if (posted) setComposeBody((current) => current === body ? "" : current)
                        else setBoardPostError(true)
                      } catch {
                        setBoardPostError(true)
                      } finally {
                        setBoardPostBusy(false)
                      }
                    }}
                    className="ml-auto min-h-9 rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white disabled:opacity-40"
                  >
                    {boardPostBusy ? "Publishing…" : "Post"}
                  </button>
                </div>
              </div>
            )}

            {(renderedBoardPosts.length > 0 || canonicalBoardStatus !== "ready" || (canonicalBoardStatus === "ready" && renderedBoardPosts.length === 0)) && (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-foreground">Discussion</h2>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <button type="button" onClick={() => void refreshBoard()} disabled={boardRefreshing} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border border-border px-3 text-[10px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40" aria-label="Refresh community board">
                      <RefreshCw size={12} className={boardRefreshing ? "animate-spin" : ""} /> Refresh
                    </button>
                    {(["all", "mine"] as const).map((f) => (
                      <button key={f} type="button" onClick={() => setBoardFilter(f)} aria-pressed={boardFilter === f} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${boardFilter === f ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"}`}>{f === "all" ? "All" : "My posts"}</button>
                    ))}
                    {(["new", "hot", "top"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setBoardSort(s)}
                        aria-pressed={boardSort === s}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          boardSort === s ? "bg-[var(--gh-green)] text-white" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input value={boardQuery} maxLength={120} onChange={(e) => setBoardQuery(e.target.value)} placeholder="Search community posts…" className="min-h-11 w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-primary/40" aria-label="Search community posts" />
                </div>
                {canonicalBoardStatus === "loading" && renderedBoardPosts.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-border bg-muted/30 px-3 py-4 text-center text-xs text-muted-foreground" role="status">Loading community posts…</p>
                ) : canonicalBoardStatus === "unavailable" ? (
                  <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-3 text-xs text-muted-foreground" role="status">Could not refresh community posts. Showing the last available posts where possible.</p>
                ) : canonicalBoardStatus === "ready" && renderedBoardPosts.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-border bg-muted/30 px-3 py-5 text-center text-xs text-muted-foreground">No discussions yet. Start the conversation with your community.</p>
                ) : null}
                {renderedBoardPosts.length > 0 && visibleBoardPosts.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-border px-3 py-5 text-center" role="status">
                    <p className="text-xs font-semibold text-foreground">No posts match these filters</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">Try another search or show all posts.</p>
                    <button type="button" onClick={() => { setBoardQuery(""); setBoardFilter("all") }} className="mt-2 min-h-9 rounded-full border border-border px-3 text-[11px] font-semibold">Clear filters</button>
                  </div>
                ) : null}
                <div className="space-y-2">
                  {visibleBoardPosts.map((p: any) => {
                    const canonical = p.durable === true || canonicalBoardPosts.some((row) => String(row.id || "") === String(p.id))
                    if (canonical) return (
                      <CommunityCanonicalPostCard
                        key={p.id}
                        communityId={community.id}
                        post={toCanonicalCommunityPost(p)}
                        isMod={isMod}
                        onPin={onPinPost}
                        onHide={onHidePost}
                      />
                    )
                    return (
                      <CommunityReadOnlyPostCard
                        key={p.id}
                        post={toCanonicalCommunityPost(p)}
                        statusLabel={p.pinned ? "Archived · pinned · read-only" : "Archived · read-only"}
                      />
                    )
                  })}
                </div>
                {canonicalBoardNextCursor ? (
                  <div className="mt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadMoreCanonicalBoardPosts()}
                      disabled={canonicalBoardLoadingMore}
                      aria-label="Load more community discussions"
                      className="min-h-10 rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-wait disabled:opacity-60"
                    >
                      {canonicalBoardLoadingMore ? "Loading discussions…" : "Load more discussions"}
                    </button>
                  </div>
                ) : null}
              </section>
            )}

            {!community.isJoined && (community.samplePosts?.length || 0) > 0 && (
              <section>
                <h2 className="mb-2 text-xs font-bold text-foreground">Sample posts</h2>
                <div className="space-y-2">
                  {community.samplePosts!.slice(0, 3).map((p) => (
                    <CommunityReadOnlyPostCard
                      key={p.id}
                      post={toCanonicalCommunityPost({ id: `sample_${p.id}`, authorName: p.author, content: p.excerpt, createdAt: 0, communityName: community.name })}
                      statusLabel="Preview · join to participate"
                    />
                  ))}
                </div>
              </section>
            )}

            {feedItems.length > 0 && (
              <section aria-labelledby="community-timeline-heading">
                <h2 id="community-timeline-heading" className="mb-2 text-xs font-bold text-foreground">
                  Community timeline
                </h2>
                <ul className="space-y-1.5">
                  {feedItems.slice(0, 12).map((item) => (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="rounded-xl border border-border/80 bg-card/80 px-3 py-2 text-[12px]"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                        {item.kind}
                      </span>
                      <p className="mt-0.5 font-medium text-foreground">
                        {item.title || item.body?.slice(0, 120) || item.authorName || "Update"}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

                        {pinnedAnnouncements.length > 0 && (
              <section>
                <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Megaphone size={14} className="text-emerald-600" />
                  Announcements
                </h2>
                <div className="space-y-2">
                  {pinnedAnnouncements.map((a) => (
                    <AnnouncementCard key={a.id} announcement={a} onEdit={isMod && onManageAnnouncement ? (input) => onManageAnnouncement(a.id, "update", input) : undefined} onDelete={isMod && onManageAnnouncement ? () => { void onManageAnnouncement(a.id, "delete") } : undefined} onPin={isMod && onManageAnnouncement ? (pinned) => { void onManageAnnouncement(a.id, pinned ? "pin" : "unpin") } : undefined} />
                  ))}
                </div>
              </section>
            )}

            {(visiblePolls.length > 0 || pollsLoading || pollsUnavailable || (community.isJoined && Boolean(onCreatePoll))) && (
              <section aria-labelledby="community-polls-heading" className="rounded-2xl border border-border bg-card p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 id="community-polls-heading" className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <BarChart3 size={14} className="text-sky-600" />
                    Community polls
                  </h2>
                  {community.isJoined && onCreatePoll && !pollsUnavailable ? (
                    <button type="button" onClick={() => setPollComposerOpen((open) => !open)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-[11px] font-semibold text-foreground hover:bg-muted">
                      <Plus size={13} /> {pollComposerOpen ? "Close" : "Create poll"}
                    </button>
                  ) : null}
                </div>
                {pollsLoading ? <p className="py-4 text-center text-xs text-muted-foreground" role="status">Loading community polls…</p> : null}
                {pollsUnavailable ? <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground" role="status">Community polls are temporarily unavailable. They are not being shown as an empty list.</p> : null}
                {pollComposerOpen && onCreatePoll && !pollsUnavailable ? (
                  <form className="mb-3 space-y-2 rounded-xl border border-border bg-muted/20 p-3" onSubmit={async (event) => {
                    event.preventDefault()
                    if (pollBusy) return
                    const cleanOptions = pollOptionDrafts.map((option) => option.trim())
                    const durationDays = Number(pollDurationDays)
                    if (!pollQuestion.trim() || cleanOptions.length < 2 || cleanOptions.some((option) => !option) || new Set(cleanOptions.map((option) => option.toLocaleLowerCase())).size !== cleanOptions.length || ![1, 3, 7, 14, 30].includes(durationDays)) {
                      setPollCreateError(true)
                      return
                    }
                    setPollBusy(true)
                    setPollCreateError(false)
                    try {
                      const ok = await onCreatePoll({ question: pollQuestion.trim(), options: cleanOptions, closesAt: Date.now() + durationDays * 24 * 60 * 60 * 1000 })
                      if (ok) {
                        setPollQuestion("")
                        setPollOptionDrafts(["", ""])
                        setPollDurationDays("7")
                        setPollComposerOpen(false)
                      } else {
                        setPollCreateError(true)
                      }
                    } catch {
                      setPollCreateError(true)
                    } finally { setPollBusy(false) }
                  }}>
                    <label className="block text-[11px] font-semibold text-foreground" htmlFor="community-poll-question">Question</label>
                    <input id="community-poll-question" required maxLength={500} value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value)} placeholder="Ask your community…" className="min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
                    {pollOptionDrafts.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input required maxLength={120} value={option} onChange={(event) => setPollOptionDrafts((current) => current.map((value, optionIndex) => optionIndex === index ? event.target.value : value))} aria-label={`Poll option ${index + 1}`} placeholder={`Option ${index + 1}`} className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
                        {pollOptionDrafts.length > 2 ? <button type="button" onClick={() => setPollOptionDrafts((current) => current.filter((_, optionIndex) => optionIndex !== index))} className="min-h-10 rounded-lg border border-border px-3 text-xs" aria-label={`Remove option ${index + 1}`}>Remove</button> : null}
                      </div>
                    ))}
                    {pollOptionDrafts.length < 8 ? <button type="button" onClick={() => setPollOptionDrafts((current) => [...current, ""])} className="min-h-9 rounded-lg border border-dashed border-border px-3 text-xs font-semibold">+ Add option</button> : null}
                    <label className="block text-[11px] font-semibold text-foreground" htmlFor="community-poll-duration">Poll closes after</label>
                    <select id="community-poll-duration" value={pollDurationDays} onChange={(event) => setPollDurationDays(event.target.value)} className="min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
                      <option value="1">1 day</option><option value="3">3 days</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option>
                    </select>
                    {pollCreateError ? <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">Check the question and options. Use 2–8 distinct, non-empty choices and try again.</p> : null}
                    <button type="submit" disabled={pollBusy || !pollQuestion.trim() || pollOptionDrafts.some((option) => !option.trim())} className="min-h-10 w-full rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-50">{pollBusy ? "Publishing…" : "Publish poll"}</button>
                  </form>
                ) : null}
                {!pollsLoading && !pollsUnavailable && visiblePolls.length === 0 ? <p className="py-4 text-center text-xs text-muted-foreground">No polls yet. {community.isJoined ? "Start a constructive conversation with a poll." : "Join this community to participate."}</p> : null}
                <div className="space-y-2">
                  {visiblePolls.map((poll) => (
                    <PollCard key={poll.id} poll={poll} onVote={onVotePoll ? (optionId) => onVotePoll(poll.id, optionId) : undefined} userVoted={(poll as any).votedOptionId ? [String((poll as any).votedOptionId)] : []} />
                  ))}
                </div>
              </section>
            )}

            {upcoming.length > 0 && (
              <section>
                <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Calendar size={14} className="text-violet-600" />
                  Upcoming events
                </h2>
                <div className="space-y-2">
                  {upcoming.map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
              </section>
            )}

            {/* Quality loop */}
            <section className="rounded-2xl border border-border bg-card p-3">
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Sparkles size={14} className="text-amber-500" />
                This week’s contributors
              </h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Quality posts and helpful replies may earn recognition. GHC for community value is{" "}
                <strong>approved only</strong> — never for spam.
              </p>
              <ul className="mt-2 space-y-1.5 text-[11px] text-muted-foreground">
                <li className="flex justify-between rounded-lg bg-muted/50 px-2 py-1.5">
                  <span>Helpful discussion</span>
                  <span className="font-semibold text-foreground">Top signal</span>
                </li>
                <li className="flex justify-between rounded-lg bg-muted/50 px-2 py-1.5">
                  <span>Event hosting</span>
                  <span className="font-semibold text-foreground">Community value</span>
                </li>
              </ul>
            </section>

            {pinnedAnnouncements.length === 0 && visiblePolls.length === 0 && upcoming.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
                <Bell size={22} className="mx-auto text-muted-foreground/50" />
                <p className="mt-2 text-sm font-semibold text-foreground">Community board</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Announcements, polls and events from moderators appear here.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "announcements" && (
          <div className="space-y-3">
            {isMod && onCreateAnnouncement ? (
              <div className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-foreground">Publish announcement</p>
                  <button
                    type="button"
                    onClick={() => setAnnounceOpen((v) => !v)}
                    className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold"
                  >
                    {announceOpen ? "Cancel" : "New"}
                  </button>
                </div>
                {announceOpen ? (
                  <div className="mt-2 space-y-2">
                    <input
                      value={announceTitle}
                      maxLength={120}
                      onChange={(e) => { setAnnounceTitle(e.target.value); setAnnounceError(false) }}
                      placeholder="Title"
                      aria-label="Announcement title"
                      className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                    />
                    <textarea
                      value={announceBody}
                      maxLength={5000}
                      onChange={(e) => { setAnnounceBody(e.target.value); setAnnounceError(false) }}
                      placeholder="Message for members…"
                      aria-label="Announcement body"
                      rows={3}
                      className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                    {announceError ? <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">Announcement was not confirmed as saved. Your text has been kept.</p> : null}
                    <button
                      type="button"
                      disabled={announceBusy || !announceTitle.trim() || !announceBody.trim() || announceTitle.trim().length > 120 || announceBody.trim().length > 5000}
                      onClick={async () => {
                        if (!onCreateAnnouncement || announceBusy) return
                        setAnnounceBusy(true)
                        setAnnounceError(false)
                        try {
                          const result = await onCreateAnnouncement({ title: announceTitle.trim(), content: announceBody.trim() })
                          if (result === false) { setAnnounceError(true); return }
                          setAnnounceTitle("")
                          setAnnounceBody("")
                          setAnnounceOpen(false)
                        } catch {
                          setAnnounceError(true)
                        } finally {
                          setAnnounceBusy(false)
                        }
                      }}
                      className="min-h-10 rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {announceBusy ? "Publishing…" : "Publish"}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
            {pinnedAnnouncements.length === 0 && announcements.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center text-xs text-muted-foreground">
                No announcements yet
              </div>
            ) : (
              sortedAnnouncements.map((a) => (
                <AnnouncementCard key={a.id} announcement={a} onEdit={isMod && onManageAnnouncement ? (input) => onManageAnnouncement(a.id, "update", input) : undefined} onDelete={isMod && onManageAnnouncement ? () => { void onManageAnnouncement(a.id, "delete") } : undefined} onPin={isMod && onManageAnnouncement ? (pinned) => { void onManageAnnouncement(a.id, pinned ? "pin" : "unpin") } : undefined} />
              ))
            )}
          </div>
        )}

        {tab === "discussion" && (
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-3 px-1 pt-1">
              <div className="min-w-0">
                <h2 className="text-sm font-bold tracking-tight text-foreground">Community discussions</h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">Board posts and replies, separate from realtime community chat.</p>
              </div>
              <span className="shrink-0 rounded-full border border-border/70 bg-card px-2.5 py-1 text-[10px] font-semibold tabular-nums text-muted-foreground">
                {renderedBoardPosts.filter((post: any) => !post.hidden).length} posts
              </span>
            </div>
            {community.isJoined && onPost ? (
              <div className="rounded-2xl border border-border bg-card p-3">
                <label htmlFor="community-discussion-compose" className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Start a discussion
                </label>
                <textarea
                  id="community-discussion-compose"
                  value={composeBody}
                  onChange={(e) => { setComposeBody(e.target.value); setDiscussionError(false) }}
                  maxLength={10000}
                  rows={3}
                  placeholder="Share something with the community…"
                  className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                />
                {discussionError ? <p className="mt-2 text-xs text-rose-700 dark:text-rose-300" role="alert">Your discussion was not published. Your draft is still here; please try again.</p> : null}
                <button
                  type="button"
                  disabled={discussionBusy || !onPost}
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent("ghc:open-compose", { detail: { mode: "post", text: composeBody, communityId: community.id, communityName: community.name } }))
                    setComposeBody("")
                  }}
                  className="mt-2 min-h-10 rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/30 dark:text-emerald-200"
                >
                  Add media & open full composer
                </button>
                <button
                  type="button"
                  disabled={!composeBody.trim() || discussionBusy || composeBody.trim().length > 10000}
                  onClick={async () => {
                    if (!onPost || discussionBusy) return
                    if (typeof navigator !== "undefined" && navigator.onLine === false) {
                      setDiscussionError(true)
                      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "You are offline — your discussion draft has been kept", type: "info" } }))
                      return
                    }
                    const body = composeBody.trim()
                    if (!body || body.length > 10000) { setDiscussionError(true); return }
                    setDiscussionBusy(true)
                    setDiscussionError(false)
                    try {
                      const posted = await onPost(body, "text")
                      if (!posted) { setDiscussionError(true); return }
                      setComposeBody((current) => current === body ? "" : current)
                      window.dispatchEvent(new CustomEvent("ghc:post-engagement", { detail: { kind: "community_board", communityId: community.id } }))
                    } catch {
                      setDiscussionError(true)
                    } finally {
                      setDiscussionBusy(false)
                    }
                  }}
                  className="mt-2 min-h-10 rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  {discussionBusy ? "Publishing…" : "Post discussion"}
                </button>
              </div>
            ) : !community.isJoined ? (
              <p className="rounded-2xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                Join this community to start a discussion.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Posting is unavailable right now.</p>
            )}
            {renderedBoardPosts.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No discussions yet.</p>
            ) : (
              <ul className="gh-community-post-list grid min-w-0 gap-4" aria-label="Community discussions">
                {[...renderedBoardPosts]
                  .filter((p: any) => !p.hidden)
                  .sort((a: any, b: any) => (Number(!!b.pinned) - Number(!!a.pinned)) || ((b.createdAt || 0) - (a.createdAt || 0)))
                  .map((p: any) => {
                    const replies = Array.isArray(p.replies) ? [...p.replies].sort((a: any, b: any) => a.createdAt - b.createdAt) : []
                    const open = !!expandedReplies[p.id]
                    const canonical = p.durable === true || canonicalBoardPosts.some((row) => String(row.id || "") === String(p.id))
                    if (canonical) return (
                      <li key={p.id} className="gh-community-post-item min-w-0 list-none">
                        <CommunityCanonicalPostCard
                          communityId={community.id}
                          post={toCanonicalCommunityPost(p)}
                          isMod={isMod}
                          onPin={onPinPost}
                            onHide={onHidePost}
                        />
                      </li>
                    )
                    return (
                      <li key={p.id} className="gh-community-post-item min-w-0 list-none">
                        <CommunityReadOnlyPostCard
                          post={toCanonicalCommunityPost(p)}
                          statusLabel={p.pinned ? "Archived · pinned · read-only" : "Archived · read-only"}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const linked = !String(p.id || "").startsWith("bpost_") && !String(p.id || "").startsWith("local_")
                                if (linked) {
                                  window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "home" }))
                                  window.dispatchEvent(new CustomEvent("ghc:open-post", { detail: { postId: String(p.id), action: "comment", source: "community" } }))
                                  return
                                }
                                setExpandedReplies((state) => ({ ...state, [p.id]: !state[p.id] }))
                              }}
                              aria-expanded={open}
                              className="min-h-9 rounded-full border border-border px-3 text-[11px] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                            >
                              Comments {p.comments || replies.length || 0}
                            </button>
                            {isMod && onPinPost && !p.pinned ? (
                              <button type="button" onClick={() => onPinPost(p.id)} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-semibold">Pin</button>
                            ) : null}
                            {isMod && onUnpinPost && p.pinned ? (
                              <button type="button" onClick={() => onUnpinPost(p.id)} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-semibold">Unpin</button>
                            ) : null}
                            {isMod && onHidePost ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (await confirmDialog({ title: "Hide this discussion?", message: "It will be removed from the community board for members.", confirmLabel: "Hide discussion", danger: true })) onHidePost(p.id)
                                }}
                                className="min-h-9 rounded-full border border-destructive/40 px-3 text-[11px] font-semibold text-destructive"
                              >Hide</button>
                            ) : null}
                          </div>
                          {open && (String(p.id || "").startsWith("bpost_") || String(p.id || "").startsWith("local_")) ? (
                            <div className="mt-2 space-y-2 border-t border-border/60 pt-2">
                              {replies.length === 0 ? (
                                <p className="text-[11px] text-muted-foreground">No replies yet.</p>
                              ) : replies.map((r: any) => (
                                <div key={r.id} className="rounded-lg bg-muted/40 px-2 py-1.5">
                                  <p className="text-[10px] font-semibold text-foreground">{r.authorName || "Member"}</p>
                                  <p className="whitespace-pre-wrap text-[12px] text-foreground">{r.body}</p>
                                </div>
                              ))}
                              {community.isJoined && onReplyToPost ? (
                                <div className="flex gap-2">
                                  <input
                                    value={replyDrafts[p.id] || ""}
                                    onChange={(e) => setReplyDrafts((state) => ({ ...state, [p.id]: e.target.value }))}
                                    placeholder="Write a reply…"
                                    aria-label="Reply to discussion"
                                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
                                  />
                                  <button
                                    type="button"
                                    disabled={!(replyDrafts[p.id] || "").trim()}
                                    onClick={() => {
                                      const body = (replyDrafts[p.id] || "").trim()
                                      if (!body) return
                                      onReplyToPost(p.id, body)
                                      setReplyDrafts((state) => ({ ...state, [p.id]: "" }))
                                    }}
                                    className="min-h-10 rounded-xl bg-[var(--gh-green)] px-3 text-[11px] font-bold text-white disabled:opacity-50"
                                  >Reply</button>
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </CommunityReadOnlyPostCard>
                      </li>
                    )
                  })}
              </ul>
            )}

            {isMod && onUnhidePost ? (
              <section className="mt-4" aria-label="Hidden discussions">
                <h3 className="text-[12px] font-bold text-foreground">Hidden discussions</h3>
                <ul className="mt-2 space-y-1">
                  {((boardPosts as any[]) || [])
                    .filter((p: any) => p.hidden)
                    .map((p: any) => (
                      <li key={p.id} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2">
                        <p className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">
                          {p.body?.slice(0, 80) || p.id}
                        </p>
                        <button
                          type="button"
                          className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold"
                          onClick={() => onUnhidePost(p.id)}
                        >
                          Unhide
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}

        {tab === "chat" && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"><MessageCircle size={19} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-foreground">Community chat</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">Chat is separate from the community Board. The owner creates it once; active community members automatically get access when the chat is set to Members.</p>
                </div>
              </div>
              {!community.isJoined ? (
                <div className="mt-4 rounded-xl bg-muted/60 p-3 text-[12px] text-muted-foreground">Join the community first. Group privacy decides whether membership is immediate or owner-approved.</div>
              ) : chatStateStatus === "loading" ? (
                <p className="mt-4 rounded-xl bg-muted/50 p-3 text-[12px] text-muted-foreground" role="status" aria-live="polite">Checking your Community Chat access…</p>
              ) : chatStateStatus === "unavailable" ? (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[12px] text-muted-foreground" role="alert"><p>Chat access could not be verified. No join or open action is available until it can be checked.</p><button type="button" onClick={() => void loadChatState()} className="mt-2 min-h-9 rounded-lg border border-border px-3 text-xs font-semibold">Retry access check</button></div>
              ) : !chatState?.enabled ? (
                chatState?.owner ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-[12px] text-muted-foreground">Create an optional chat and choose how members enter it.</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" disabled={chatBusy} onClick={() => void runChatAction("create", "members")} className="min-h-11 rounded-xl bg-[var(--gh-green)] px-3 text-xs font-bold text-white disabled:opacity-60">Create · Members join</button>
                      <button type="button" disabled={chatBusy} onClick={() => void runChatAction("create", "approval")} className="min-h-11 rounded-xl border border-border bg-background px-3 text-xs font-bold disabled:opacity-60">Create · Approval</button>
                    </div>
                  </div>
                ) : <p className="mt-4 text-[12px] text-muted-foreground">The owner has not created a chat for this community.</p>
              ) : chatState?.chatMember ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
                  <div><p className="text-xs font-bold text-foreground">You’re in the chat</p><p className="text-[11px] text-muted-foreground">Messages open in the dedicated Messages experience.</p></div>
                  <button type="button" onClick={() => onOpenChat?.()} className="min-h-10 shrink-0 rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white">Open chat</button>
                </div>
              ) : chatState?.requestStatus === "pending" ? (
                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-[12px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">Your chat request is waiting for the owner’s approval.</div>
              ) : chatState?.privacy === "approval" ? (
                <button type="button" disabled={chatBusy} onClick={() => void runChatAction("join")} className="mt-4 min-h-11 w-full rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white disabled:opacity-60">Request chat access</button>
              ) : (
                <div className="mt-4 rounded-xl bg-muted/60 p-3 text-[12px] text-muted-foreground" role="status">
                  Your active community membership includes this chat. Access is being synchronized; retry the access check if it does not appear shortly.
                  <button type="button" onClick={() => void loadChatState()} className="mt-2 min-h-9 rounded-lg border border-border px-3 text-xs font-semibold">Refresh chat access</button>
                </div>
              )}
            </div>
            {chatState?.chatMember ? (
              <button type="button" disabled={muteBusy || !onMute} aria-pressed={!!community.isMuted} onClick={() => {
                if (muteBusy || !onMute) return
                setMuteBusy(true)
                // The server-backed community mute state is the only source of truth; nothing is flipped locally.
                void Promise.resolve().then(() => onMute()).catch(() => {}).finally(() => setMuteBusy(false))
              }} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-muted-foreground disabled:opacity-60">
                <VolumeX size={14} /> {muteBusy ? "Saving…" : community.isMuted ? "Chat muted · tap to unmute" : "Mute chat"}
              </button>
            ) : null}
            <p className="text-[11px] leading-relaxed text-muted-foreground">Board posts, announcements and events stay in Communities. Realtime chat stays in Messages so each feature has one clear home.</p>
          </div>
        )}

        {tab === "events" && (
          <div className="space-y-4">
            {isMod && onCreateEvent ? (
              <section className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <div><h2 className="text-sm font-bold text-foreground">Community events</h2><p className="text-[11px] text-muted-foreground">Create a scheduled gathering for members</p></div>
                  <button type="button" onClick={() => setEventComposerOpen((open) => !open)} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground"><Plus size={14} /> {eventComposerOpen ? "Close" : "Create event"}</button>
                </div>
                {eventComposerOpen ? (
                  <form className="mt-3 grid gap-2" onSubmit={async (event) => {
                    event.preventDefault()
                    if (eventBusy || !onCreateEvent || !eventTitle.trim() || !eventStart || !eventEnd) return
                    const startsAt = new Date(eventStart).getTime()
                    const endsAt = new Date(eventEnd).getTime()
                    const virtualLink = eventVirtualLink.trim()
                    let validVirtualLink = true
                    if (virtualLink) {
                      try { validVirtualLink = new URL(virtualLink).protocol === "https:" } catch { validVirtualLink = false }
                    }
                    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt || startsAt <= Date.now() || !validVirtualLink) { setEventError(true); return }
                    setEventBusy(true)
                    setEventError(false)
                    try {
                      const ok = await onCreateEvent({ title: eventTitle.trim(), description: eventDescription.trim(), startsAt, endsAt, location: eventLocation.trim() || undefined, virtualLink: virtualLink || undefined, category: eventCategory })
                      if (ok) { setEventTitle(""); setEventDescription(""); setEventStart(""); setEventEnd(""); setEventLocation(""); setEventVirtualLink(""); setEventComposerOpen(false) }
                      else setEventError(true)
                    } catch { setEventError(true) }
                    finally { setEventBusy(false) }
                  }}>
                    {eventError ? <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">Check the event times and HTTPS meeting link, or try publishing again. Your draft is preserved.</p> : null}
                    <input required maxLength={120} value={eventTitle} onChange={(event) => { setEventTitle(event.target.value); setEventError(false) }} placeholder="Event title" aria-label="Event title" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm" />
                    <textarea maxLength={5000} value={eventDescription} onChange={(event) => setEventDescription(event.target.value)} placeholder="What should members know?" aria-label="Event description" rows={3} className="rounded-xl border border-border bg-background px-3 py-2 text-sm" />
                    <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-[11px] text-muted-foreground">Starts<input required type="datetime-local" value={eventStart} onChange={(event) => setEventStart(event.target.value)} className="min-h-10 min-w-0 rounded-xl border border-border bg-background px-2 text-xs text-foreground" /></label><label className="grid gap-1 text-[11px] text-muted-foreground">Ends<input required type="datetime-local" value={eventEnd} onChange={(event) => setEventEnd(event.target.value)} className="min-h-10 min-w-0 rounded-xl border border-border bg-background px-2 text-xs text-foreground" /></label></div>
                    <input maxLength={300} value={eventLocation} onChange={(event) => setEventLocation(event.target.value)} placeholder="Location (optional)" aria-label="Event location" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm" />
                    <input maxLength={2048} type="url" value={eventVirtualLink} onChange={(event) => { setEventVirtualLink(event.target.value); setEventError(false) }} placeholder="Virtual meeting link (HTTPS, optional)" aria-label="Virtual meeting link" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm" />
                    <select value={eventCategory} onChange={(event) => setEventCategory(event.target.value as typeof eventCategory)} aria-label="Event category" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm"><option value="meeting">Meeting</option><option value="social">Social</option><option value="workshop">Workshop</option><option value="discussion">Discussion</option><option value="celebration">Celebration</option></select>
                    <button type="submit" disabled={eventBusy || !eventTitle.trim() || !eventStart || !eventEnd} className="min-h-11 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{eventBusy ? "Publishing…" : "Publish event"}</button>
                  </form>
                ) : null}
              </section>
            ) : null}
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Events and activities are how this community meets offline and online — not just another chat thread.
            </p>
            <p className="text-[11px] text-muted-foreground">{participationHub.summaryLine}</p>
            <section aria-labelledby="community-upcoming-events">
              <h3 id="community-upcoming-events" className="text-[12px] font-bold text-foreground">
                Upcoming
              </h3>
              {upcoming.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-dashed border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
                  No upcoming events
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  {upcoming.map((e) => (
                    <EventCard key={e.id} event={e} onAttend={onRsvp ? (attending) => onRsvp(e.id, attending) : undefined} onSetRsvp={onSetRsvp ? (status) => onSetRsvp(e.id, status) : undefined} onCancel={isMod && onManageEvent ? () => onManageEvent(e.id, "cancel") : undefined} onRestore={isMod && onManageEvent ? () => onManageEvent(e.id, "restore") : undefined} />
                  ))}
                </div>
              )}
            </section>
            <section aria-labelledby="community-past-events">
              <h3 id="community-past-events" className="text-[12px] font-bold text-foreground">
                Past
              </h3>
              {(() => {
                const now = Date.now()
                const past = (events || []).filter((e: any) => {
                  const t = e.startsAt || e.startAt || e.date || 0
                  return Number(t) > 0 && Number(t) < now
                })
                if (past.length === 0) {
                  return (
                    <p className="mt-2 text-[11px] text-muted-foreground">No past events.</p>
                  )
                }
                return (
                  <div className="mt-2 space-y-2 opacity-80">
                    {past.slice(0, 5).map((e: any) => (
                      <EventCard key={e.id} event={e} />
                    ))}
                  </div>
                )
              })()}
            </section>
            {isMod && cancelledEvents.length > 0 ? (
              <section aria-labelledby="community-cancelled-events" className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3">
                <h3 id="community-cancelled-events" className="text-[12px] font-bold text-foreground">Cancelled events</h3>
                <p className="mt-1 text-[11px] text-muted-foreground">Only moderators can restore a cancelled event. Restoration is refused after the event end time.</p>
                <div className="mt-2 space-y-2">{cancelledEvents.slice(0, 20).map((event: any) => <EventCard key={event.id} event={event} onRestore={onManageEvent ? () => onManageEvent(event.id, "restore") : undefined} />)}</div>
              </section>
            ) : null}
          </div>
        )}

        {tab === "members" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Roles: Owner · Admin · Moderator · Member</p>
                {memberDirectoryLoading ? <p className="mt-1 text-[10px] text-muted-foreground" role="status">Loading verified member directory…</p> : null}
                {memberDirectoryUnavailable ? <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-amber-700 dark:text-amber-300" role="status"><span>Live member directory is unavailable. Showing only the available membership snapshot; names and roles may be incomplete.</span><button type="button" onClick={() => void loadMemberDirectory(false)} disabled={memberDirectoryLoading} className="min-h-8 rounded-lg border border-current/30 px-2 font-semibold disabled:opacity-50">Retry</button></div> : null}
              </div>
              {isMod && onInviteMember ? (
                <button
                  type="button"
                  onClick={() => setInviteOpen((v) => !v)}
                  className="min-h-10 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-100"
                >
                  {inviteOpen ? "Close invite" : "Invite member"}
                </button>
              ) : null}
            </div>

            {isMod && pendingJoinRequests.length > 0 ? (
              <section aria-label="Pending join requests" className="space-y-2">
                <h3 className="text-[12px] font-bold text-foreground">Pending join requests</h3>
                {pendingJoinRequests.map((uid, index) => (
                  <div
                    key={uid}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 dark:border-amber-900/40 dark:bg-amber-950/30"
                  >
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {`Applicant ${index + 1}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => onApproveRequest?.(uid)}
                      className="min-h-10 rounded-xl bg-[var(--gh-green)] px-3 text-[11px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineRequest?.(uid)}
                      className="min-h-10 rounded-xl border border-border bg-card px-3 text-[11px] font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      Decline
                    </button>
                  </div>
                ))}
              </section>
            ) : isMod ? (
              <p className="text-[11px] text-muted-foreground">No pending join requests.</p>
            ) : null}

            {inviteOpen && isMod && onInviteMember ? (
              <section aria-label="Invite a member" className="space-y-2 rounded-2xl border border-border bg-card p-3">
                <h3 className="text-[12px] font-bold text-foreground">Invite someone</h3>
                {inviteCandidates.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    No eligible people to invite right now.
                  </p>
                ) : (
                  inviteCandidates.slice(0, 8).map((c) => (
                    <div key={c.id} className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{c.name}</p>
                      <button
                        type="button"
                        disabled={inviteBusy === c.id}
                        onClick={async () => {
                          setInviteBusy(c.id)
                          try {
                            await onInviteMember(c.id)
                          } finally {
                            setInviteBusy(null)
                          }
                        }}
                        className="min-h-10 rounded-xl bg-[var(--gh-green)] px-3 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        {inviteBusy === c.id ? "…" : "Invite"}
                      </button>
                    </div>
                  ))
                )}
              </section>
            ) : null}

            {membersWithRoles.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground" role={memberDirectoryUnavailable ? "alert" : "status"}>
                {memberDirectoryUnavailable ? "Member data could not be verified. Retry before treating this as an empty directory." : memberDirectoryLoading ? "Loading verified members…" : "No members to show yet."}
              </p>
            ) : (
              membersWithRoles.map((m) => {
                const roleKey = String(m.role || "member").toLowerCase()
                const isSelf = m.id === meId
                const isOwnerRow = roleKey === "owner" || m.id === (community as { createdBy?: string }).createdBy
                const canManage =
                  Boolean(onSetRole) &&
                  (verifiedCommunityRole === "owner" || verifiedCommunityRole === "admin") &&
                  !isSelf &&
                  !isOwnerRow
                return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-background">
                    {m.photo ? (
                      <LazyImage src={m.photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-muted-foreground">
                        {(m.name || "?").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {m.name}{isSelf ? " · You" : ""}
                    </p>
                    <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${ROLE_BADGE[roleKey] || ROLE_BADGE.member}`}>
                      {isOwnerRow ? "Owner" : roleKey}
                    </span>
                  </div>
                  {!isSelf ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent("ghc:open-profile", { detail: { userId: m.id } }))}
                        className="min-h-9 rounded-full border border-border px-3 text-[10px] font-bold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        aria-label={`View ${m.name}'s profile`}
                      >
                        View profile
                      </button>
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent("ghc:start-chat", { detail: { userId: m.id, userName: m.name, userPhoto: m.photo || "" } }))}
                        className="min-h-9 rounded-full bg-emerald-600 px-3 text-[10px] font-bold text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        aria-label={`Message ${m.name}`}
                      >
                        Message
                      </button>
                    </div>
                  ) : null}
                  {canManage ? (
                    <div className="flex w-full flex-wrap gap-1.5 sm:w-auto sm:justify-end">
                      {roleKey !== "admin" ? (
                        <button
                          type="button"
                          className="min-h-8 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[10px] font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
                          onClick={() => onSetRole?.(m.id, "admin")}
                        >
                          Make admin
                        </button>
                      ) : null}
                      {roleKey !== "moderator" ? (
                        <button
                          type="button"
                          className="min-h-8 rounded-full border border-sky-200 bg-sky-50 px-2.5 text-[10px] font-bold text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100"
                          onClick={() => onSetRole?.(m.id, "moderator")}
                        >
                          Make moderator
                        </button>
                      ) : null}
                      {roleKey !== "member" ? (
                        <button
                          type="button"
                          className="min-h-8 rounded-full border border-border bg-muted/60 px-2.5 text-[10px] font-bold text-foreground"
                          onClick={() => onSetRole?.(m.id, "member")}
                        >
                          Make member
                        </button>
                      ) : null}
                      {onRemoveMember ? (
                        <button
                          type="button"
                          className="min-h-8 rounded-full border border-red-200 bg-red-50 px-2.5 text-[10px] font-bold text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-100"
                          onClick={() => onRemoveMember(m.id)}
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                )
              })
            )}

            {memberDirectoryHasMore ? (
              <button type="button" disabled={memberDirectoryLoading} onClick={() => void loadMemberDirectory(true)} className="min-h-10 w-full rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground disabled:opacity-50">
                {memberDirectoryLoading ? "Loading members…" : "Load more members"}
              </button>
            ) : null}

            {community.isJoined ? (
              <CommunityPeopleYouMayKnow
                suggestions={peopleSuggestions}
                communityName={community.name}
                blockedUserIds={ghcSession.blockedUsers || []}
                onOpenProfile={(userId) => {
                  try {
                    window.dispatchEvent(
                      new CustomEvent("ghc:open-profile", { detail: { userId } })
                    )
                  } catch {
                    /* */
                  }
                }}
              />
            ) : null}
          </div>
        )}


        {tab === "mod" && isMod && (
          <div className="space-y-4" aria-label="Moderation console">
            <section className="rounded-2xl border border-emerald-600/20 bg-gradient-to-br from-emerald-50/90 to-card p-4 dark:from-emerald-950/30">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Settings2 size={16} /> Moderation console
              </h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Review membership requests, reports and recent moderation activity.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-semibold">
                <span className="rounded-full bg-white/80 px-2.5 py-1 ring-1 ring-border dark:bg-card">
                  Role: {formatCommunityRole(verifiedCommunityRole || "guest")}
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-1 ring-1 ring-border dark:bg-card">
                  Pending joins: {pendingJoinRequests.length}
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-1 ring-1 ring-border dark:bg-card">
                  Open reports: {allReports.filter((r) => r.status === "open").length}
                </span>
                {serverBannedMembers !== null ? <span className="rounded-full bg-white/80 px-2.5 py-1 ring-1 ring-border dark:bg-card">Banned members: {serverBannedMembers.length}</span> : null}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4">
              <h3 className="text-xs font-bold text-foreground">Join queue</h3>
              {pendingJoinRequests.length === 0 ? (
                <p className="mt-2 text-[12px] text-muted-foreground">No pending join requests.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {pendingJoinRequests.map((uid, index) => (
                    <li key={uid} className="flex items-center justify-between gap-2 rounded-xl border border-border/60 px-3 py-2">
                      <span className="truncate text-[12px] font-medium text-foreground">{`Applicant ${index + 1}`}</span>
                      <div className="flex shrink-0 gap-1.5">
                        {onApproveRequest ? (
                          <button
                            type="button"
                            onClick={() => onApproveRequest(uid)}
                            className="rounded-full bg-emerald-700 px-3 py-1 text-[10px] font-bold text-white"
                          >
                            Approve
                          </button>
                        ) : null}
                        {(onDeclineRequest || onRejectRequest) ? (
                          <button
                            type="button"
                            onClick={() => (onDeclineRequest || onRejectRequest)?.(uid)}
                            className="rounded-full border border-border px-3 py-1 text-[10px] font-bold text-muted-foreground"
                          >
                            Decline
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4">
              <h3 className="text-xs font-bold text-foreground">Quick actions</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab("announcements")}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-bold"
                >
                  Post update
                </button>
                <button
                  type="button"
                  onClick={() => setTab("members")}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-bold"
                >
                  Manage members
                </button>
                <button
                  type="button"
                  onClick={() => setTab("about")}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-bold"
                >
                  Rules & about
                </button>
                <button
                  type="button"
                  onClick={() => setTab("board")}
                  className="rounded-full border border-border px-3 py-1.5 text-[11px] font-bold"
                >
                  Review board
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4" aria-label="Moderation log">
              <h3 className="text-xs font-bold text-foreground">Recent moderation log</h3>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{serverGovernanceLog !== null ? "Moderation history synced" : "Recent history could not be loaded"}</p>
              {moderationLog.length === 0 ? (
                <p className="mt-2 text-[12px] text-muted-foreground">No moderation actions yet.</p>
              ) : (
                <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-[11px]">
                  {moderationLog.slice(0, 30).map((e) => (
                    <li key={e.id} className="rounded-lg bg-muted/40 px-2 py-1.5">
                      <span className="font-semibold capitalize">{e.action}</span>
                      {" · "}
                      {e.targetType} {String(e.targetId || "").slice(0, 12)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {tab === "resources" && (
          <div className="space-y-3">
            <section className="rounded-2xl border border-border bg-card p-4" aria-label="Community resources">
              <div className="flex items-center justify-between gap-2"><div><h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><Pin size={15} /> Community resources</h2><p className="mt-1 text-[11px] text-muted-foreground">Guides, links and shared materials published for this community.</p></div>
                {isMod && onCreateResource ? <button type="button" onClick={() => setResourceComposerOpen((open) => !open)} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground"><Plus size={14} /> Add</button> : null}
              </div>
              {isMod && onCreateResource && resourceComposerOpen ? (
                <form className="mt-3 grid gap-2" onSubmit={async (event) => {
                  event.preventDefault()
                  if (resourceBusy || !resourceTitle.trim() || (!resourceUrl.trim() && !resourceContent.trim())) return
                  const cleanUrl = resourceUrl.trim()
                  let validUrl = true
                  if (cleanUrl) { try { validUrl = new URL(cleanUrl).protocol === "https:" } catch { validUrl = false } }
                  if (!validUrl) { setResourceError(true); return }
                  setResourceBusy(true)
                  setResourceError(false)
                  try {
                    const ok = await onCreateResource({ title: resourceTitle.trim(), description: resourceDescription.trim(), type: resourceType, url: cleanUrl || undefined, content: resourceContent.trim() || undefined })
                    if (ok) { setResourceTitle(""); setResourceDescription(""); setResourceUrl(""); setResourceContent(""); setResourceComposerOpen(false) }
                    else setResourceError(true)
                  } catch { setResourceError(true) }
                  finally { setResourceBusy(false) }
                }}>
                  {resourceError ? <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">Resource was not saved. Use an HTTPS link and check the required fields; your draft is preserved.</p> : null}
                  <input required maxLength={120} value={resourceTitle} onChange={(event) => { setResourceTitle(event.target.value); setResourceError(false) }} placeholder="Resource title" aria-label="Resource title" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm" />
                  <textarea maxLength={1500} value={resourceDescription} onChange={(event) => setResourceDescription(event.target.value)} placeholder="Short description" aria-label="Resource description" rows={2} className="rounded-xl border border-border bg-background px-3 py-2 text-sm" />
                  <select value={resourceType} onChange={(event) => setResourceType(event.target.value as typeof resourceType)} aria-label="Resource type" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm"><option value="link">Link</option><option value="guide">Guide</option><option value="document">Document</option><option value="template">Template</option><option value="media">Media</option></select>
                  <input maxLength={2048} type="url" value={resourceUrl} onChange={(event) => { setResourceUrl(event.target.value); setResourceError(false) }} placeholder="https://… (optional)" aria-label="Resource URL" className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm" />
                  <textarea maxLength={20000} value={resourceContent} onChange={(event) => setResourceContent(event.target.value)} placeholder="Or add the guide content here" aria-label="Resource content" rows={4} className="rounded-xl border border-border bg-background px-3 py-2 text-sm" />
                  <button type="submit" disabled={resourceBusy || !resourceTitle.trim() || (!resourceUrl.trim() && !resourceContent.trim())} className="min-h-11 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{resourceBusy ? "Publishing…" : "Publish resource"}</button>
                </form>
              ) : null}
              {Array.isArray((community as any).resources) && (community as any).resources.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {((community as any).resources as any[]).slice(0, 50).map((resource) => (
                    <PinnedResourceCard key={resource.id || resource.title} resource={resource} onRemove={isMod && onManageResource ? () => { void onManageResource(resource.id, "delete") } : undefined} onPin={isMod && onManageResource ? (pinned) => { void onManageResource(resource.id, pinned ? "pin" : "unpin") } : undefined} />
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted-foreground">
                  {community.isJoined ? "No resources have been shared yet." : "Join this community to access member resources."}
                </p>
              )}
            </section>
          </div>
        )}

        {tab === "about" && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Shield size={14} /> About
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {community.description || "No description yet."}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Privacy: <span className="font-semibold capitalize text-foreground">{community.privacy}</span>
                {community.category ? ` · ${community.category}` : ""}
                {community.region ? ` · ${community.region}` : ""}
              </p>
              {community.region && (
                <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Local chapter signal: grounded in {community.region}
                </p>
              )}
            </section>
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="text-xs font-bold text-foreground">Roles that matter</h2>
              <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                <li><strong className="text-foreground">Owner</strong> — full settings, roles, delete community</li>
                <li><strong className="text-foreground">Admin</strong> — settings, roles, removals</li>
                <li><strong className="text-foreground">Moderator</strong> — moderation, announcements, slow mode</li>
                <li><strong className="text-foreground">Member</strong> — post, discuss, chat per rules</li>
              </ul>
            </section>
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="text-xs font-bold text-foreground">Rules</h2>
              {rules.length > 0 ? (
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-muted-foreground">
                  {rules.map((r, i) => <li key={`${i}-${r.slice(0, 24)}`}>{r}</li>)}
                </ol>
              ) : <p className="mt-2 text-[11px] text-muted-foreground">No community rules have been published yet.</p>}
            </section>
            {(community as any).stats && (verifiedCommunityRole === "owner" || verifiedCommunityRole === "admin") && (
              <section className="rounded-2xl border border-border bg-card p-4">
                <h2 className="text-sm font-bold text-foreground">Community insights</h2>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold">{(community as any).stats.membersJoinedThisWeek ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground">New members / wk</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold">{(community as any).stats.postsThisWeek ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground">Posts / wk</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold">{(community as any).stats.activeChatApprox ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground">Active chat ~</p>
                  </div>
                </div>
              </section>
            )}
            {(community as any).inviteCode && community.isJoined && (
              <section className="rounded-2xl border border-border bg-card p-4">
                <h2 className="text-xs font-bold text-foreground">Invite code</h2>
                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-emerald-700">{(community as any).inviteCode}</p>
                <p className="text-[11px] text-muted-foreground">Share for private / invite-only joins</p>
                <button
                  type="button"
                  className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--gh-green)] px-3 text-[11px] font-bold text-white"
                  onClick={() => {
                    void shareText({
                      title: community.name || "GreenHaven community",
                      message: `Join ${community.name || "this community"} on GreenHaven. Invite code: ${(community as any).inviteCode}`,
                    })
                  }}
                >
                  <Share2 size={14} aria-hidden /> Share invite
                </button>
              </section>
            )}
            <section className="rounded-2xl border border-border bg-card p-4" aria-label="Community activity digest">
              <h2 className="text-sm font-bold text-foreground">Recent activity</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                A quick look at what members have been doing.
              </p>
              {activityDigest.summaryLines.length === 0 ? (
                <p className="mt-2 text-[12px] text-muted-foreground">No activity to summarize yet.</p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] text-foreground">
                  {activityDigest.summaryLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4" aria-label="Community governance">
              <h2 className="text-xs font-bold text-foreground">Community status</h2>
              <p className="mt-1 text-[12px] text-foreground">
                <span className="font-semibold">{lifecycleLabel(lifecycle)}</span>
                {" · "}
                <span className="capitalize text-muted-foreground">{governanceModel.role}</span>
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                {healthSnapshot.signals.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
              {isMod && onTransitionLifecycle ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["active", "quiet", "archived"] as const).map((next) => (
                    <button
                      key={next}
                      type="button"
                      disabled={lifecycle === next}
                      onClick={() => onTransitionLifecycle(next)}
                      className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold capitalize disabled:opacity-40"
                    >
                      Mark {next}
                    </button>
                  ))}
                </div>
              ) : null}
              {isMod && lifecycleSuggestion.suggested && onTransitionLifecycle ? (
                <div
                  className={`mt-3 rounded-xl border p-3 ${
                    lifecycleSuggestion.severity === "warning"
                      ? "border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30"
                      : "border-emerald-300/60 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20"
                  }`}
                  role="status"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    Suggested status
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-foreground">
                    {lifecycleSuggestion.reason}
                  </p>
                  <button
                    type="button"
                    className="mt-2 min-h-9 rounded-full bg-foreground px-3 text-[11px] font-bold text-background"
                    onClick={async () => {
                      const next = lifecycleSuggestion.suggested
                      if (!next) return
                      if (await confirmDialog({ title: `Mark this community as "${next}"?`, message: "This action is never applied automatically.", confirmLabel: "Update status" })) onTransitionLifecycle(next)
                    }}
                  >
                    Mark as {lifecycleSuggestion.suggested}
                  </button>
                </div>
              ) : null}
            </section>

            {isMod && adminHealth ? (
              <section className="rounded-2xl border border-border bg-card p-4" aria-label="Admin health analytics">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold text-foreground">Community health</h2>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      Non-financial engagement signals for moderators only.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      adminHealth.grade === "healthy"
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
                        : adminHealth.grade === "needs_attention"
                          ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40"
                          : adminHealth.grade === "quiet"
                            ? "bg-muted text-muted-foreground"
                            : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {adminHealth.gradeLabel}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold text-foreground">{adminHealth.engagementScore}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">Engagement</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold text-foreground">{adminHealth.unansweredCount}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">Unanswered</p>
                  </div>
                  <div className="rounded-xl bg-muted/50 px-2 py-2">
                    <p className="text-sm font-bold text-foreground">{adminHealth.openReportCount}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">Open reports</p>
                  </div>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <div>Members: <span className="font-semibold text-foreground">{adminHealth.memberCount}</span></div>
                  <div>Discussions: <span className="font-semibold text-foreground">{adminHealth.discussionCount}</span></div>
                  <div>Events: <span className="font-semibold text-foreground">{adminHealth.upcomingEventCount}</span></div>
                  <div>Resources: <span className="font-semibold text-foreground">{adminHealth.resourceCount}</span></div>
                  <div className="col-span-2">
                    Last activity:{" "}
                    <span className="font-semibold text-foreground">
                      {adminHealth.daysSinceLastActivity === null
                        ? "—"
                        : adminHealth.daysSinceLastActivity === 0
                          ? "Today"
                          : `${adminHealth.daysSinceLastActivity}d ago`}
                    </span>
                  </div>
                </dl>
                {adminHealth.recommendations.length > 0 ? (
                  <ul className="mt-2 space-y-1 rounded-xl border border-border/80 bg-muted/30 p-2.5 text-[11px] text-foreground">
                    {adminHealth.recommendations.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {isMod ? (
              <section className="rounded-2xl border border-border bg-card p-4" aria-label="Safety queue">
                <h2 className="text-xs font-bold text-foreground">Safety queue</h2>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Review reports from members and take moderation action.
                </p>
                {openReports.length === 0 ? (
                  <p className="mt-2 text-[12px] text-muted-foreground">No open reports.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {openReports.map((r) => (
                      <li key={r.id} className="rounded-xl border border-border bg-muted/30 p-2.5">
                        <p className="text-[12px] font-semibold text-foreground capitalize">
                          {r.targetType} · {r.reason}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Target {r.targetId.slice(0, 16)} · {new Date(r.createdAt).toLocaleString()}
                        </p>
                        {r.note ? (
                          <p className="mt-1 text-[11px] text-muted-foreground">{r.note}</p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={reportActionBusy !== null}
                            className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold disabled:cursor-wait disabled:opacity-50"
                            onClick={() => void updateReportStatus(r.id, "reviewing")}
                          >
                            {reportActionBusy === r.id ? "Saving…" : "Reviewing"}
                          </button>
                          <button
                            type="button"
                            disabled={reportActionBusy !== null}
                            className="min-h-9 rounded-full bg-[var(--gh-green)] px-3 text-[11px] font-bold text-white disabled:cursor-wait disabled:opacity-50"
                            onClick={() => void updateReportStatus(r.id, "resolved")}
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            disabled={reportActionBusy !== null}
                            className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold text-muted-foreground disabled:cursor-wait disabled:opacity-50"
                            onClick={() => void updateReportStatus(r.id, "dismissed")}
                          >
                            Dismiss
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {allReports.filter((r) => r.status !== "open").length > 0 ? (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    {allReports.filter((r) => r.status !== "open").length} closed reports
                  </p>
                ) : null}
              </section>
            ) : null}

            {isMod ? (
              <section className="rounded-2xl border border-border bg-card p-4" aria-label="Moderation log">
                <h2 className="text-xs font-bold text-foreground">Moderation log</h2>
                <p className="mt-1 text-[10px] text-muted-foreground">{serverGovernanceLog !== null ? "Moderation history synced" : "Recent history could not be loaded"}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Recent moderation actions for this community.
                </p>
                {moderationLog.length === 0 ? (
                  <p className="mt-2 text-[12px] text-muted-foreground">No moderation actions yet.</p>
                ) : (
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px]">
                    {moderationLog.slice(0, 20).map((e) => (
                      <li key={e.id} className="rounded-lg bg-muted/40 px-2 py-1">
                        <span className="font-semibold capitalize">{e.action}</span>
                        {" · "}
                        {e.targetType} {e.targetId.slice(0, 12)}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}

            {onReportCommunity ? (
              <section data-gh-community-safety-report className="rounded-2xl border border-border bg-card p-4" aria-label="Report community">
                <h2 className="text-xs font-bold text-foreground">Safety</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Report content or this community if it violates GreenHaven guidelines. Reports go to moderators.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      ["spam", "Spam"],
                      ["harassment", "Harassment"],
                      ["safety", "Safety"],
                      ["misinformation", "Misinfo"],
                      ["other", "Other"],
                    ] as const
                  ).map(([reason, label]) => (
                    <button
                      key={reason}
                      type="button"
                      className="min-h-9 rounded-full border border-destructive/30 px-3 text-[11px] font-bold text-destructive"
                      onClick={async () => {
                        if (await confirmDialog({ title: `Submit a ${label.toLowerCase()} report?`, message: "Your report will be reviewed by the appropriate moderation flow.", confirmLabel: "Submit report", danger: true })) {
                          onReportCommunity({ targetType: "community", targetId: community.id, reason })
                          setSafetyTick((t) => t + 1)
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}


            {Array.isArray((community as any).activities) && (community as any).activities.length > 0 ? (
              <section className="rounded-2xl border border-border bg-card p-4" aria-label="Community activities">
                <h2 className="text-xs font-bold text-foreground">Activities</h2>
                <ul className="mt-2 space-y-1.5">
                  {((community as any).activities as any[]).slice(0, 6).map((a) => (
                    <li key={a.id || a.title} className="rounded-xl border border-border px-3 py-2 text-[12px] font-medium text-foreground">
                      {a.title || a.name || "Activity"}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

                        <div className="flex flex-col gap-2">
              {onMute && community.isJoined && (
                <button
                  type="button"
                  onClick={onMute}
                  className="min-h-10 rounded-xl border border-border text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  aria-pressed={!!community.isMuted}
                >
                  {community.isMuted ? "Unmute community" : "Mute community"}
                </button>
              )}
              {onLeave && community.isJoined && verifiedCommunityRole !== "owner" && (
                <button type="button" onClick={onLeave} className="min-h-10 rounded-xl border border-destructive/40 text-xs font-bold text-destructive">
                  Leave community
                </button>
              )}
              {onReportCommunity ? (
                <button
                  type="button"
                  onClick={() => document.querySelector<HTMLElement>("[data-gh-community-safety-report]")?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
                  className="min-h-10 text-xs font-semibold text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Report community
                </button>
              ) : null}
            </div>
            {isMod && (
              <button
                type="button"
                onClick={() => setTab("mod")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
              >
                <Settings2 size={14} />
                Open moderation console
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
