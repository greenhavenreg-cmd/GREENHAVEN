"use client"

import { GHCSearchField } from "./filtering/ghc-search-field"
/**
 * Messages — inbox + thread UI.
 * Performance: focused context, message window, tab-leave cleanup.
 * UX: All / Unread / Communities filters, clear empty states.
 */
import { useCallback, useEffect, useMemo, useRef, useState, startTransition, memo } from "react"
import { secureUUID } from "@/lib/secure-id"
import { startDirectCallFromThread } from "@/lib/messaging/call-bridge"
import { readCallHistory, type CallHistoryEntry } from "@/lib/calls/call-history"
import { recordVoiceNote, isVoiceNoteSupported } from "@/lib/messaging/voice-note-recorder"
import { useGHCMessaging, useGHC } from "@/contexts/ghc-context"
import { useRegionalContext } from "@/contexts/regional-context"
import { getProductMessage } from "@/lib/i18n/product"
import { useDomainEvents } from "@/lib/realtime/use-domain-events"
import { useSectionRefresh } from "@/hooks/use-section-refresh"
import { IdentityService } from "@/lib/identity/identity-service"
import { userFacingError, toastError } from "@/lib/ux/user-facing-errors"
import {
  ConversationItem,
  ConversationSearchBar,
  MessageBubble,
  MessageInput,
  ChatHeader,
  EmptyMessagesState,
} from "./message-components"
import type { Conversation, MatchEntry, Message } from "@/lib/ghc-types"
import { Users, MessageCircle, ArrowRight, ShieldCheck, Sparkles, Search, Images, X, FileText, AudioLines, Info, Inbox, UserRound, MailOpen, UserPlus, Archive, Phone, Video, Clock3 } from "lucide-react"
import { LazyImage } from "./lazy-image"
import { navigateTo } from "@/lib/navigation/navigate"
import { isDurableMessagingEnabled } from "@/lib/messaging/durable-flag"
import { apiTouchConversationPresence, apiListMessages, apiGetConversationPrefs, apiSetConversationPrefs } from "@/lib/messaging/server-messaging-sync"
import { isCommunityMessagingConversation } from "@/lib/messaging/conversation-classification"
import { buildRelationshipOutcome } from "@/lib/relationship-outcomes"
import { FilterSummary } from "./filtering/filter-summary"
import { GroupInvitesPanel } from "./group-invites-panel"
import { matchesFilterQuery } from "@/lib/filtering/filter-utils"
import { plural } from "@/lib/ui/plural"

const MESSAGE_WINDOW = 40
const WINDOW_STEP = 24

type InboxFilter = "all" | "dms" | "groups" | "unread" | "requests" | "communities" | "archived"
type PeerPresence = { userId: string; online: boolean; lastSeenAt: number | null; isTyping: boolean }

function formatLastSeen(lastSeenAt: number | null | undefined): string {
  if (!lastSeenAt || !Number.isFinite(lastSeenAt)) return "Last seen unavailable"
  const elapsed = Math.max(0, Date.now() - lastSeenAt)
  if (elapsed < 60_000) return "Last seen just now"
  if (elapsed < 60 * 60_000) return `Last seen ${Math.floor(elapsed / 60_000)} min ago`
  if (elapsed < 24 * 60 * 60_000) return `Last seen ${Math.floor(elapsed / (60 * 60_000))} hr ago`
  if (elapsed < 7 * 24 * 60 * 60_000) return `Last seen ${Math.floor(elapsed / (24 * 60 * 60_000))} d ago`
  return `Last seen ${new Date(lastSeenAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`
}

function isCommunityConversation(c: Conversation): boolean {
  return isCommunityMessagingConversation(c)
}

function messageDraftStorageKey(conversationId: string): string {
  const accountId = IdentityService.getCurrentUserId() || "anonymous"
  return `ghc.message-draft.v2.${encodeURIComponent(accountId)}.${encodeURIComponent(conversationId)}`
}

function mapOlderMessage(raw: Record<string, unknown>): Message | null {
  const id = String(raw.id || raw.message_id || "").trim()
  if (!id) return null
  const created = raw.createdAt ?? raw.created_at
  const createdAt = typeof created === "number" && Number.isFinite(created) ? created : Date.parse(String(created || ""))
  const status = String(raw.status || "sent")
  const media = Array.isArray(raw.mediaAttachments) ? raw.mediaAttachments : []
  return {
    id, senderId: String(raw.senderId || raw.sender_id || ""), text: String(raw.body || raw.text || ""),
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
    status: (["sending", "sent", "delivered", "read", "failed", "deleted"].includes(status) ? status : "sent") as Message["status"],
    isEdited: Boolean(raw.editedAt || raw.edited_at),
    editedAt: raw.editedAt || raw.edited_at ? Date.parse(String(raw.editedAt || raw.edited_at)) : undefined,
    deletedAt: raw.deletedAt || raw.deleted_at ? Date.parse(String(raw.deletedAt || raw.deleted_at)) : undefined,
    isDeleted: Boolean(raw.deletedAt || raw.deleted_at || status === "deleted"),
    replyTo: typeof raw.replyTo === "string" ? raw.replyTo : typeof raw.reply_to_message_id === "string" ? raw.reply_to_message_id : undefined,
    mediaAttachments: media.slice(0, 4).flatMap((item) => {
      if (!item || typeof item !== "object") return []
      const a = item as Record<string, unknown>
      const url = String(a.url || "")
      if (!url || url.startsWith("blob:") || url.startsWith("data:")) return []
      const rawType = String(a.type || "file")
      const mimeType = typeof a.mimeType === "string" ? a.mimeType : undefined
      const type = rawType === "file" && mimeType?.toLowerCase().startsWith("audio/") ? "voice" : rawType
      return [{ id: String(a.id || ""), type: (["image", "gif", "file", "voice", "video"].includes(type) ? type : "file") as NonNullable<Message["mediaAttachments"]>[number]["type"], url, fileName: typeof a.fileName === "string" ? a.fileName : undefined, mimeType, size: typeof a.size === "number" ? a.size : typeof a.sizeBytes === "number" ? a.sizeBytes : undefined, duration: typeof a.duration === "number" ? a.duration : undefined }]
    }),
    reactionCounts: raw.reactionCounts && typeof raw.reactionCounts === "object" ? raw.reactionCounts as Record<string, number> : {},
    viewerReactions: Array.isArray(raw.viewerReactions) ? raw.viewerReactions.filter((v): v is string => typeof v === "string") : [],
  }
}

export function MessageScreen() {
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([])
  const [callHistorySource, setCallHistorySource] = useState<"device" | "server">("device")
  const regional = useRegionalContext()
  const msg = useCallback((key: Parameters<typeof getProductMessage>[0]) => getProductMessage(key, regional.locale), [regional.locale])
  const messaging = useGHCMessaging()
  const currentIdentityId = IdentityService.getCurrentUserId()
  const { conversations: rawConversations, sendMessage, sendMediaMessage,
    loadConversationMessages, markConversationRead, refreshConversations } = messaging
  const {
    deleteMessage,
    editMessage,
    replyToMessage,
    addMessageReaction,
    pinMessage,
    unpinMessage,
    reportContent,
    matches,
    friends,
    candidates,
    following,
    followers,
    blockedUsers,
  } = useGHC() as unknown as {
    deleteMessage?: (conversationId: string, messageId: string, deleteForEveryone?: boolean) => Promise<void>
    editMessage?: (conversationId: string, messageId: string, newText: string) => Promise<boolean>
    replyToMessage?: (conversationId: string, replyToMessageId: string, text: string) => Promise<boolean>
    addMessageReaction?: (conversationId: string, messageId: string, emoji: string) => Promise<void>
    pinMessage?: (conversationId: string, messageId: string) => Promise<void>
    unpinMessage?: (conversationId: string, messageId: string) => Promise<void>
    reportContent?: (targetType: "user" | "post" | "comment" | "message" | "story" | "group", targetId: string, reason: string, details?: string) => Promise<void>
    matches?: MatchEntry[]
    friends?: unknown[]
    candidates?: unknown[]
    following?: Array<Record<string, unknown> | string>
    followers?: string[]
    blockedUsers?: string[]
  }
  const ghc = {
    pinConversation: async (id: string, pinned: boolean) => {
      if (pinned) await messaging.pinConversation?.(id)
      else await messaging.unpinConversation?.(id)
    },
    archiveConversation: async (id: string, archived: boolean) => {
      if (archived) await messaging.archiveConversation?.(id)
      else await messaging.unarchiveConversation?.(id)
    },
    muteConversation: async (id: string, muted: boolean) => {
      if (muted) await messaging.muteConversation?.(id)
      else await messaging.unmuteConversation?.(id)
    },
    matches: Array.isArray(matches) ? matches : [],
    matchIds: Array.isArray(matches) ? matches.map((match) => match.userId).filter(Boolean) : [],
    friends: Array.isArray(friends) ? friends : [],
    blockedUsers: Array.isArray(blockedUsers) ? blockedUsers : [],
    candidates: Array.isArray(candidates) ? candidates : [],
    following: Array.isArray(following) ? following : [],
    followers: Array.isArray(followers) ? followers : [],
  }

  const conversations = useMemo(
    () => (Array.isArray(rawConversations) ? (rawConversations as Conversation[]) : []),
    [rawConversations],
  )

  const [query, setQuery] = useState("")
  /** Debounced query for filtering — keeps typing responsive on long inboxes */
  const [queryDebounced, setQueryDebounced] = useState("")
  const [filter, setFilter] = useState<InboxFilter>("all")
  const filterTabRefs = useRef<Partial<Record<InboxFilter, HTMLButtonElement | null>>>({})
  const [inboxRefreshing, setInboxRefreshing] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [draftConversationId, setDraftConversationId] = useState<string | null>(null)
  const lastScreenSendRef = useRef<{ key: string; at: number }>({ key: "", at: 0 })
  const [sending, setSending] = useState(false)
  const [schedulePanelOpen, setSchedulePanelOpen] = useState(false)
  const [scheduleAt, setScheduleAt] = useState("")
  const [scheduleBusy, setScheduleBusy] = useState(false)
  const [scheduleFeatureAvailable, setScheduleFeatureAvailable] = useState(false)
  const [scheduledItems, setScheduledItems] = useState<Array<{ id: string; body: string; scheduledAt: string; status: string }>>([])
  const [scheduledItemsLoading, setScheduledItemsLoading] = useState(false)
  const [cancellingScheduleId, setCancellingScheduleId] = useState<string | null>(null)
  const [expiryRetention, setExpiryRetention] = useState<number | null>(null)
  const [expiryLoaded, setExpiryLoaded] = useState(false)
  const [expiryFeatureAvailable, setExpiryFeatureAvailable] = useState(false)
  const [expiryBusy, setExpiryBusy] = useState(false)
  const [expiryError, setExpiryError] = useState("")
  const [windowSize, setWindowSize] = useState(MESSAGE_WINDOW)
  const [olderMessages, setOlderMessages] = useState<Message[]>([])
  const [olderConversationId, setOlderConversationId] = useState<string | null>(null)
  const [olderHasMore, setOlderHasMore] = useState(false)
  const [olderLoading, setOlderLoading] = useState(false)
  const [olderError, setOlderError] = useState("")
  const olderScrollRef = useRef<{ height: number; top: number } | null>(null)
  // Preserve the reader's position when new messages arrive; only follow the tail
  // when the reader was already near it or explicitly sends a message.
  const stickToBottomRef = useRef(true)
  const pullStartYRef = useRef<number | null>(null)
  const olderRequestRef = useRef<AbortController | null>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [pendingMediaRetries, setPendingMediaRetries] = useState<Array<{ id: string; conversationId: string; url: string; kind: "image" | "video" | "file" | "voice"; fileName: string; createdAt: number }>>([])
  const [retryingMediaId, setRetryingMediaId] = useState<string | null>(null)
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyPreview, setReplyPreview] = useState<string | null>(null)
  const [messageSearchOpen, setMessageSearchOpen] = useState(false)
  const [messageSearchQuery, setMessageSearchQuery] = useState("")
  const [serverSearchResults, setServerSearchResults] = useState<Message[] | null>(null)
  const [serverSearchTotal, setServerSearchTotal] = useState(0)
  const [serverSearchLoading, setServerSearchLoading] = useState(false)
  const [serverSearchError, setServerSearchError] = useState("")
  const [sharedMediaOpen, setSharedMediaOpen] = useState(false)
  const [conversationDetailsOpen, setConversationDetailsOpen] = useState(false)
  const [groupCreateOpen, setGroupCreateOpen] = useState(false)
  const [groupTitle, setGroupTitle] = useState("")
  const [groupRequestId, setGroupRequestId] = useState("")
  const [groupInviteIds, setGroupInviteIds] = useState<string[]>([])
  const [groupCreateBusy, setGroupCreateBusy] = useState(false)
  const [contactShareBusy, setContactShareBusy] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editingMessageText, setEditingMessageText] = useState("")
  const [savingMessageEdit, setSavingMessageEdit] = useState(false)
  const [forwardingMessageId, setForwardingMessageId] = useState<string | null>(null)
  const [forwardTargetId, setForwardTargetId] = useState("")
  const [forwardingBusy, setForwardingBusy] = useState(false)
  const [contactShareRequest, setContactShareRequest] = useState<{ conversationId: string; id: string } | null>(null)
  const messageSearchInputRef = useRef<HTMLInputElement>(null)
  const [peerPresence, setPeerPresence] = useState<PeerPresence | null>(null)
  const [threadContext, setThreadContext] = useState<{ type?: string; orderId?: string; listingId?: string } | null>(null)
  const [presenceSynced, setPresenceSynced] = useState(false)
  const [conversationPrefs, setConversationPrefs] = useState<{ readReceiptsEnabled: boolean; quickReaction: string; loaded: boolean }>({ readReceiptsEnabled: true, quickReaction: "❤️", loaded: false })
  const [savingConversationPref, setSavingConversationPref] = useState<string | null>(null)
  const [conversationPrefsError, setConversationPrefsError] = useState("")
  const typingActiveRef = useRef(false)
  const typingIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const durablePreferred = isDurableMessagingEnabled()
  const bottomRef = useRef<HTMLDivElement>(null)
  const markedRef = useRef<string | null>(null)
  const pendingOpenRef = useRef<{ conversationId?: string; peerUserId?: string; kind?: string } | null>(null)


  useEffect(() => {
    const onPrefetch = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (id === "messages") {
        try { window.dispatchEvent(new CustomEvent("ghc:messages-soft-revalidate")) } catch { /* */ }
      }
    }
    window.addEventListener("ghc:prefetch-tab", onPrefetch as EventListener)
    return () => window.removeEventListener("ghc:prefetch-tab", onPrefetch as EventListener)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const sync = () => setIsOffline(!navigator.onLine)
    sync()
    const onOnline = () => {
      sync()
      try {
        window.dispatchEvent(new CustomEvent("ghc:messaging-reconcile"))
      } catch {
        /* */
      }
    }
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", sync)
    }
  }, [])


  // Realtime-first message reconciliation. Push events trigger the open thread
  // immediately; the shared section coordinator owns focus/visibility/online recovery.
  useDomainEvents(["MESSAGE_CREATED", "MESSAGE_UPDATED", "MESSAGE_DELETED", "CONVERSATION_CREATED"], (event) => {
    const payload = event.payload
    const conversationId = String(
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? ((payload as Record<string, unknown>).conversationId || (payload as Record<string, unknown>).conversation_id || "")
        : "",
    ).trim()
    if (!selectedId || (conversationId && conversationId !== selectedId)) return
    void loadConversationMessages?.(selectedId).catch(() => {})
    void markConversationRead?.(selectedId)
  }, [selectedId, loadConversationMessages, markConversationRead])

  useSectionRefresh("messages", async () => {
    if (document.visibilityState === "hidden") return
    // Refresh open thread and keep inbox list current (names, unread, order)
    try {
      await refreshConversations()
    } catch { /* transient inbox refresh failure; retain last known inbox */ }
    if (selectedId) {
      await loadConversationMessages?.(selectedId)
    }
  }, {
    minIntervalMs: 5_000,
    events: ["ghc:new-message", "ghc:messaging-reconcile", "ghc:messages-refresh"],
  })

  // A WebSocket transport is optional and currently defaults to LocalTransport
  // when no realtime endpoint is configured. Poll durable server history while
  // the app is visible so messages from other devices/users still arrive.
  // The active thread is reconciled frequently; the inbox is refreshed less often.
  useEffect(() => {
    let threadInFlight = false
    let inboxInFlight = false

    const syncThread = async () => {
      if (!selectedId || document.visibilityState === "hidden" || threadInFlight) return
      threadInFlight = true
      try {
        await loadConversationMessages?.(selectedId)
      } catch {
        // Keep the last confirmed history; the next bounded poll retries.
      } finally {
        threadInFlight = false
      }
    }

    const syncInbox = async () => {
      if (document.visibilityState === "hidden" || inboxInFlight) return
      inboxInFlight = true
      try {
        await refreshConversations()
      } catch {
        // Preserve the current inbox during transient network failures.
      } finally {
        inboxInFlight = false
      }
    }

    const threadTimer = window.setInterval(() => { void syncThread() }, 5_000)
    const inboxTimer = window.setInterval(() => { void syncInbox() }, 15_000)
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      void syncThread()
      void syncInbox()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onVisible)

    return () => {
      window.clearInterval(threadTimer)
      window.clearInterval(inboxTimer)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", onVisible)
    }
  }, [selectedId, loadConversationMessages, refreshConversations])

  useEffect(() => {
    if (!selectedId) return
    const onVis = () => {
      if (document.visibilityState === "visible") {
        try {
          void markConversationRead?.(selectedId)
        } catch { /* */ }
      }
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [selectedId, markConversationRead])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    olderRequestRef.current?.abort()
    olderRequestRef.current = null
    setOlderConversationId(selectedId)
    setOlderMessages([])
    setOlderHasMore(false)
    setOlderError("")
    setOlderLoading(false)
    olderScrollRef.current = null
    ;(async () => {
      try {
        const result = await loadConversationMessages?.(selectedId)
        if (!cancelled && result?.ok) setOlderHasMore(result.count >= 80)
      } catch {
        if (!cancelled) setOlderError("Could not load the conversation history.")
      }
    })()
    return () => { cancelled = true; olderRequestRef.current?.abort() }
  }, [selectedId, loadConversationMessages])

  useEffect(() => {
    const handle = window.setTimeout(() => setQueryDebounced(query), 180)
    return () => window.clearTimeout(handle)
  }, [query])


  useEffect(() => {
    const onTab = (e: Event) => {
      const detail = (e as CustomEvent).detail
      const tab = typeof detail === "string" ? detail : detail?.tab
      if (typeof tab === "string" && tab !== "messages") {
        // Keep the conversation-scoped draft in state/storage when leaving Messages.
        setSelectedId(null)
        setThreadContext(null)
        setWindowSize(MESSAGE_WINDOW)
      }
    }
    const resolvePeer = (peer: string) => {
      const rows = (conversations || []) as Array<{
        id?: string
        participantId?: string
        otherUserId?: string
        userId?: string
      }>
      const hit = rows.find((c) => {
        const p = String(c.participantId || c.otherUserId || c.userId || "")
        return p === peer
      })
      return hit?.id ? String(hit.id) : ""
    }
    const onOpenConversation = (e: Event) => {
      const detail = (e as CustomEvent).detail || {}
      let id = String(detail.conversationId || "").trim()
      const peer = String(detail.peerUserId || detail.userId || "").trim()
      const kind = String(detail.kind || "").toLowerCase()
      const contextType = String(detail.contextType || detail.context || "").toLowerCase()
      const orderId = String(detail.orderId || "").trim() || undefined
      const listingId = String(detail.listingId || "").trim() || undefined
      if (!id && peer) id = resolvePeer(peer)
      if (!id) {
        // Conversations may not be loaded yet — retry when list updates
        pendingOpenRef.current = { conversationId: detail.conversationId, peerUserId: peer || undefined, kind }
        return
      }
      pendingOpenRef.current = null
      startTransition(() => {
        if (kind === "community") {
          setFilter("communities")
        }
        if (contextType || orderId || listingId) {
          setThreadContext({ type: contextType || undefined, orderId, listingId })
        } else {
          setThreadContext(null)
        }
        setSelectedId(id)
        stickToBottomRef.current = true
        setDraft("")
        setWindowSize(MESSAGE_WINDOW)
        markedRef.current = null
      })
    }
    const onReconcile = () => {
      // Reconnect must refresh durable inbox + active thread state without
      // replacing the conversation-scoped draft or moving the reader.
      const conversationId = selectedId
      const wasFollowingLatest = stickToBottomRef.current
      setWindowSize(MESSAGE_WINDOW)
      markedRef.current = null
      void (async () => {
        try {
          await refreshConversations()
          if (conversationId) {
            await loadConversationMessages?.(conversationId)
          }
          // Preserve the reader's intent across reconciliation. The message
          // list effect will follow the bottom only if they were already there.
          stickToBottomRef.current = wasFollowingLatest
        } catch {
          // A failed refresh is not proof that the conversation is empty.
          // Keep the last known messages and allow the next reconciliation.
        }
      })()
    }
    window.addEventListener("ghc:navigate-tab", onTab as EventListener)
    window.addEventListener("ghc:tab-change", onTab as EventListener)
    window.addEventListener("ghc:open-conversation", onOpenConversation as EventListener)
    window.addEventListener("ghc:messaging-reconcile", onReconcile as EventListener)
    return () => {
      window.removeEventListener("ghc:navigate-tab", onTab as EventListener)
      window.removeEventListener("ghc:tab-change", onTab as EventListener)
      window.removeEventListener("ghc:open-conversation", onOpenConversation as EventListener)
      window.removeEventListener("ghc:messaging-reconcile", onReconcile as EventListener)
    }
  }, [conversations, selectedId, refreshConversations, loadConversationMessages])

  // Flush deep-link open once conversations hydrate
  useEffect(() => {
    const pending = pendingOpenRef.current
    if (!pending) return
    let id = String(pending.conversationId || "").trim()
    const peer = String(pending.peerUserId || "").trim()
    if (!id && peer) {
      const hit = (conversations || []).find((c: { id?: string; participantId?: string; otherUserId?: string; userId?: string }) => {
        const p = String(c.participantId || c.otherUserId || c.userId || "")
        return p === peer
      })
      if (hit?.id) id = String(hit.id)
    }
    if (!id) return
    pendingOpenRef.current = null
    startTransition(() => {
      if (String(pending.kind || "").toLowerCase() === "community") {
        setFilter("communities")
      }
      setSelectedId(id)
      setDraft("")
      setWindowSize(MESSAGE_WINDOW)
      markedRef.current = null
    })
  }, [conversations])

  // Restore a conversation-specific draft instead of losing useful work when users move around the app.
  useEffect(() => {
    if (!selectedId || typeof window === "undefined") return
    try {
      const saved = window.localStorage.getItem(messageDraftStorageKey(selectedId)) || ""
      setDraft(saved)
      setDraftConversationId(selectedId)
    } catch {
      setDraftConversationId(selectedId)
    }
  }, [selectedId, currentIdentityId])

  useEffect(() => {
    if (!selectedId || draftConversationId !== selectedId || typeof window === "undefined") return
    const key = messageDraftStorageKey(selectedId)
    try {
      if (draft.trim()) window.localStorage.setItem(key, draft)
      else window.localStorage.removeItem(key)
    } catch { /* storage is best-effort */ }
  }, [draft, selectedId, draftConversationId, currentIdentityId])

  const requestCount = useMemo(
    () => conversations.filter((c) => c && !c.isArchived && Boolean((c as Conversation & { isRequest?: boolean }).isRequest)).length,
    [conversations],
  )

  const unreadCount = useMemo(
    () =>
      conversations.filter(
        (c) => c && !c.isArchived && (c.unread || (c.unreadCount || 0) > 0),
      ).length,
    [conversations],
  )

  const communityConversationCount = useMemo(
    () => conversations.filter((c) => c && !c.isArchived && isCommunityConversation(c)).length,
    [conversations],
  )

  const groupConversationCount = useMemo(
    () => conversations.filter((c) => c && !c.isArchived && !isCommunityConversation(c) && (c.conversationType === "group" || (c as Conversation & { kind?: string }).kind === "group")).length,
    [conversations],
  )

  const archivedCount = useMemo(
    () => conversations.filter((c) => c && Boolean(c.isArchived)).length,
    [conversations],
  )

  const relationshipOutcome = useMemo(
    () => buildRelationshipOutcome({
      unreadCount,
      requestCount,
      conversationCount: conversations.filter((c) => c && !c.isArchived).length,
      communityConversationCount,
      connectionCount: ghc.friends.length,
      matchCount: ghc.matches.length,
    }),
    [unreadCount, requestCount, conversations, communityConversationCount, ghc.friends.length, ghc.matches.length],
  )

  const list = useMemo(() => {
    const q = queryDebounced.trim().toLowerCase()
    // Build a peer lookup from session graph so inbox rows never show blank names/photos
    // when the conversation payload omitted display fields.
    const peerIndex = new Map<string, { name?: string; photo?: string }>()
    const indexPeer = (id: unknown, name?: unknown, photo?: unknown) => {
      const key = String(id || "").trim()
      if (!key) return
      const prev = peerIndex.get(key) || {}
      const n = typeof name === "string" && name.trim() ? name.trim() : prev.name
      const ph = typeof photo === "string" && photo.trim() ? photo.trim() : prev.photo
      peerIndex.set(key, { name: n, photo: ph })
    }
    try {
      for (const c of (ghc.candidates || []) as Array<Record<string, unknown>>) {
        indexPeer(c.id || c.userId, c.displayName || c.name, c.avatarUrl || c.photo || c.profilePhoto)
      }
      for (const f of (ghc.friends || []) as Array<Record<string, unknown> | string>) {
        if (typeof f === "string") continue
        indexPeer(f.id || f.userId, f.displayName || f.name, f.avatarUrl || f.photo || f.profilePhoto)
      }
      for (const m of ghc.matches || []) {
        indexPeer(m.userId || m.id, m.userName, m.userPhoto)
      }
      // Phase 4: include following graph for DM name/photo enrichment.
      for (const f of (ghc.following || []) as Array<Record<string, unknown> | string>) {
        if (typeof f === "string") {
          indexPeer(f)
          continue
        }
        indexPeer(f.id || f.userId, f.displayName || f.name, f.avatarUrl || f.photo || f.profilePhoto)
      }
    } catch {
      /* best-effort enrichment */
    }

    let rows = conversations.filter(Boolean).map((c) => {
      if (isCommunityConversation(c)) return c
      const peerId = String(c.participantId || (c as { otherUserId?: string }).otherUserId || "").trim()
      if (!peerId) return c
      const hit = peerIndex.get(peerId)
      if (!hit) return c
      const needsName =
        !c.participantName ||
        c.participantName === "User" ||
        c.participantName === "Unknown" ||
        c.participantName === peerId ||
        /^user[_-]/i.test(c.participantName)
      const needsPhoto = !c.participantPhoto && !c.groupPhoto
      if (!needsName && !needsPhoto) return c
      return {
        ...c,
        participantName: needsName && hit.name ? hit.name : c.participantName,
        participantPhoto: needsPhoto && hit.photo ? hit.photo : c.participantPhoto,
      }
    })
    if (filter === "archived") {
      rows = rows.filter((c) => Boolean(c.isArchived))
    } else {
      rows = rows.filter((c) => !c.isArchived)
    }
    if (filter === "unread") {
      rows = rows.filter((c) => Boolean(c.unread) || (c.unreadCount || 0) > 0)
    } else if (filter === "requests") {
      rows = rows.filter((c) => Boolean((c as Conversation & { isRequest?: boolean }).isRequest))
    } else if (filter === "communities") {
      rows = rows.filter(isCommunityConversation)
    } else if (filter === "dms") {
      rows = rows.filter((c) => !isCommunityConversation(c) && c.conversationType !== "group" && (c as Conversation & { kind?: string }).kind !== "group")
    } else if (filter === "groups") {
      rows = rows.filter((c) => !isCommunityConversation(c) && (c.conversationType === "group" || (c as Conversation & { kind?: string }).kind === "group"))
    }
    if (q) {
      rows = rows.filter((c) => matchesFilterQuery(q, c.participantName, c.groupName, c.lastMessage))
    }
    return rows.slice().sort((a, b) => {
      const pin = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned))
      if (pin !== 0) return pin
      return (b.lastMessageTime || 0) - (a.lastMessageTime || 0)
    })
  }, [conversations, queryDebounced, filter, ghc.candidates, ghc.friends, ghc.matches, ghc.following])

  const selected = useMemo(() => {
    if (!selectedId) return null
    return (
      list.find((c) => c.id === selectedId) ||
      conversations.find((c) => c.id === selectedId) ||
      null
    )
  }, [list, conversations, selectedId])

  const selectedIsCommunity = selected ? isCommunityConversation(selected) : false

  // Conversation controls are viewer-specific and must be hydrated from the
  // authenticated durable endpoint; never infer privacy settings from defaults.
  useEffect(() => {
    let active = true
    if (!selectedId) return
    setConversationPrefs({ readReceiptsEnabled: true, quickReaction: "❤️", loaded: false })
    setConversationPrefsError("")
    void apiGetConversationPrefs(selectedId).then((result) => {
      if (!active) return
      if (!result.httpOk || result.ok !== true) {
        setConversationPrefsError("Conversation settings could not be loaded. Your saved settings have not been changed.")
        return
      }
      setConversationPrefs({
        readReceiptsEnabled: typeof result.read_receipts_enabled === "boolean" ? result.read_receipts_enabled : true,
        quickReaction: typeof result.quick_reaction === "string" && result.quick_reaction ? result.quick_reaction : "❤️",
        loaded: true,
      })
    }).catch(() => {
      if (active) setConversationPrefsError("Conversation settings are temporarily unavailable.")
    })
    return () => { active = false }
  }, [selectedId])

  const saveConversationPreference = async (key: "readReceiptsEnabled" | "quickReaction", value: boolean | string) => {
    if (!selectedId || savingConversationPref) return
    const previous = conversationPrefs
    setSavingConversationPref(key)
    setConversationPrefsError("")
    setConversationPrefs((current) => ({ ...current, [key]: value }))
    try {
      const result = await apiSetConversationPrefs(selectedId, key === "readReceiptsEnabled"
        ? { readReceiptsEnabled: value as boolean }
        : { quickReaction: value as string })
      if (!result.httpOk || result.ok !== true || result.durable !== true) {
        setConversationPrefs(previous)
        setConversationPrefsError("That setting was not saved to your account. Please try again.")
        return
      }
    } catch {
      setConversationPrefs(previous)
      setConversationPrefsError("That setting could not be saved. Check your connection and retry.")
    } finally {
      setSavingConversationPref(null)
    }
  }

  const saveMessageEdit = async () => {
    if (!selectedId || !editingMessageId || savingMessageEdit) return
    const nextText = editingMessageText.trim()
    if (!nextText || nextText.length > 8000) return
    setSavingMessageEdit(true)
    try {
      const saved = await editMessage?.(selectedId, editingMessageId, nextText)
      if (saved !== true) return
      setEditingMessageId(null)
      setEditingMessageText("")
    } finally {
      setSavingMessageEdit(false)
    }
  }

  const forwardSelectedMessage = async () => {
    if (!forwardingMessageId || !forwardTargetId || forwardingBusy) return
    const source = [...(selected?.messages || []), ...(olderConversationId === selectedId ? olderMessages : [])].find((item) => item.id === forwardingMessageId)
    if (!source || source.isDeleted || source.isDeletedForEveryone) return
    setForwardingBusy(true)
    try {
      const content = String(source.text || "").trim()
      if (!content) {
        toastError("This message has no text to forward. Attachments are not forwarded from this action.")
        return
      }
      const senderLabel = source.senderId === IdentityService.getCurrentUserId() || source.senderId === "current-user"
        ? "you"
        : selected && (selected.conversationType === "group" || isCommunityConversation(selected))
          ? `a member of ${selected.groupName || selected.participantName || "this conversation"}`
          : (selected?.participantName || "a conversation member")
      const forwardedText = `↪ Forwarded from ${senderLabel}:\n\n${content.slice(0, 7920)}`
      const sent = await sendMessage?.(forwardTargetId, forwardedText)
      if (!sent) throw new Error("FORWARD_NOT_CONFIRMED")
      setForwardingMessageId(null)
      setForwardTargetId("")
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "Message forwarded", type: "success" } }))
    } catch {
      toastError("The message could not be forwarded. Please try again.")
    } finally {
      setForwardingBusy(false)
    }
  }

  useEffect(() => {
    if (!conversationDetailsOpen || !selected?.participantId || selectedIsCommunity || selected.conversationType === "group") return
    let active = true
    const peerId = selected.participantId
    setCallHistorySource("device")
    setCallHistory(readCallHistory().filter((entry) => entry.peerUserId === peerId).slice(0, 8))
    const controller = new AbortController()
    void fetch(`/api/messaging/calls/history?peer=${encodeURIComponent(peerId)}`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload?.ok || !Array.isArray(payload.history)) return
        if (!active) return
        setCallHistory(payload.history as CallHistoryEntry[])
        setCallHistorySource("server")
      })
      .catch(() => undefined)
    return () => { active = false; controller.abort() }
  }, [conversationDetailsOpen, selected?.participantId, selected?.conversationType, selectedIsCommunity])

  const createGroupFromSelectedDm = async () => {
    if (!selected || groupCreateBusy || !groupTitle.trim()) return
    setGroupCreateBusy(true)
    try {
      const response = await fetch("/api/messaging/conversations/group", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceConversationId: selected.id, title: groupTitle.trim(), invitedUserIds: groupInviteIds, clientRequestId: groupRequestId }), cache: "no-store",
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.ok || !payload?.conversationId) throw new Error(payload?.error || "GROUP_CREATE_UNAVAILABLE")
      setGroupCreateOpen(false); setGroupTitle(""); setGroupRequestId(""); setGroupInviteIds([]); setConversationDetailsOpen(false)
      await refreshConversations()
      window.dispatchEvent(new CustomEvent("ghc:group-invites-refresh"))
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: `Group created. ${Number(payload.invitedCount) || 0} invitations sent; members join after accepting.`, type: "success" } }))
    } catch (error) {
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: error instanceof Error ? error.message : "Could not create group", type: "error" } }))
    } finally { setGroupCreateBusy(false) }
  }

  const shareOwnContactInSelected = async () => {
    if (!selected || contactShareBusy) return
    setContactShareBusy(true)
    const requestId = contactShareRequest?.conversationId === selected.id
      ? contactShareRequest.id
      : secureUUID()
    setContactShareRequest({ conversationId: selected.id, id: requestId })
    try {
      const response = await fetch(`/api/messaging/conversations/${encodeURIComponent(selected.id)}/contacts`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientMessageId: requestId }), cache: "no-store",
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.ok) throw new Error(payload?.error || "CONTACT_SHARE_UNAVAILABLE")
      await loadConversationMessages?.(selected.id)
      setContactShareRequest(null)
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "Your public GreenHaven profile was shared", type: "success" } }))
    } catch (error) {
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: error instanceof Error ? error.message : "Could not share profile", type: "error" } }))
    } finally { setContactShareBusy(false) }
  }

  const groupCandidates = useMemo(() => {
    const byId = new Map<string, { id: string; name: string }>()
    const blocked = new Set((ghc.blockedUsers || []).map(String))
    for (const item of [...ghc.friends, ...ghc.candidates]) {
      const id = typeof item === "string" ? item.trim() : String((item as any)?.userId || (item as any)?.id || (item as any)?.ghUserId || "").trim()
      if (!id || id === selected?.participantId || blocked.has(id)) continue
      const name = typeof item === "string" ? item : String((item as any)?.name || (item as any)?.displayName || (item as any)?.username || id)
      byId.set(id, { id, name: name.slice(0, 120) })
    }
    return [...byId.values()].slice(0, 30)
  }, [ghc.friends, ghc.candidates, ghc.blockedUsers, selected?.participantId])

  const allMessages: Message[] = useMemo(() => {
    const raw = Array.isArray(selected?.messages) ? selected.messages : []
    const byId = new Map<string, Message>()
    if (olderConversationId === selectedId) {
      for (const message of olderMessages) byId.set(message.id, message)
    }
    for (const message of raw) byId.set(message.id, message)
    return [...byId.values()].sort((a, b) => a.createdAt - b.createdAt)
  }, [selected?.messages, olderMessages, olderConversationId, selectedId])

  const fetchOlderMessages = useCallback(async () => {
    if (!selectedId || olderLoading || !olderHasMore || !allMessages.length) return
    const oldest = allMessages[0]
    olderRequestRef.current?.abort()
    const controller = new AbortController()
    olderRequestRef.current = controller
    setOlderLoading(true)
    setOlderError("")
    const scroller = bottomRef.current?.parentElement
    if (scroller) olderScrollRef.current = { height: scroller.scrollHeight, top: scroller.scrollTop }
    try {
      const response = await apiListMessages(selectedId, { limit: 80, before: oldest.createdAt, beforeId: oldest.id, signal: controller.signal })
      if (!response.httpOk || response.ok !== true || !Array.isArray(response.messages)) throw new Error(response.error || "HISTORY_UNAVAILABLE")
      const page = response.messages.map((row: Record<string, unknown>) => mapOlderMessage(row)).filter(Boolean) as Message[]
      const existingIds = new Set(allMessages.map((message) => message.id))
      const addedCount = page.reduce((count, message) => count + (existingIds.has(message.id) ? 0 : 1), 0)
      setOlderMessages((current) => {
        const byId = new Map<string, Message>(current.map((message): [string, Message] => [message.id, message]))
        for (const message of page) byId.set(message.id, message)
        return [...byId.values()].sort((a, b) => a.createdAt - b.createdAt)
      })
      setOlderHasMore(page.length >= 80 && addedCount > 0)
      if (addedCount > 0) setWindowSize((size) => size + addedCount)
      else { setOlderHasMore(false); olderScrollRef.current = null }
    } catch (error) {
      if (!controller.signal.aborted) {
        setOlderError(error instanceof Error ? error.message : "Could not load earlier messages")
        olderScrollRef.current = null
      }
    } finally {
      if (olderRequestRef.current === controller) olderRequestRef.current = null
      if (!controller.signal.aborted) setOlderLoading(false)
    }
  }, [selectedId, olderLoading, olderHasMore, allMessages])

  const stopTyping = useCallback(() => {
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current)
      typingIdleTimerRef.current = null
    }
    const wasTyping = typingActiveRef.current
    typingActiveRef.current = false
    if (wasTyping && selectedId) void apiTouchConversationPresence(selectedId, "stop_typing").catch(() => null)
  }, [selectedId])

  const handleDraftChange = useCallback((value: string) => {
    const boundedValue = value.slice(0, 8000)
    setDraft(boundedValue)
    if (!selectedId || !boundedValue.trim()) {
      stopTyping()
      return
    }
    if (!typingActiveRef.current) {
      typingActiveRef.current = true
      void apiTouchConversationPresence(selectedId, "typing").catch(() => null)
    }
    if (typingIdleTimerRef.current) clearTimeout(typingIdleTimerRef.current)
    typingIdleTimerRef.current = setTimeout(() => {
      typingActiveRef.current = false
      typingIdleTimerRef.current = null
      void apiTouchConversationPresence(selectedId, "stop_typing").catch(() => null)
    }, 1800)
  }, [selectedId, stopTyping])

  // Poll only while a thread is open. The server returns presence only for active
  // conversation members and expires online/typing leases automatically.
  useEffect(() => {
    if (!selectedId) {
      setPeerPresence(null)
      setPresenceSynced(false)
      return
    }
    setPeerPresence(null)
    setPresenceSynced(false)
    let disposed = false
    let inFlight = false
    const syncPresence = async () => {
      if (disposed || inFlight || document.visibilityState !== "visible") return
      inFlight = true
      try {
        const response = await apiTouchConversationPresence(selectedId, typingActiveRef.current ? "typing" : "heartbeat")
        if (!disposed && response?.ok && Array.isArray(response.presence)) {
          const peerId = selected?.participantId
          const peer = (response.presence as PeerPresence[]).find((item) => item.userId === peerId) || (response.presence as PeerPresence[])[0] || null
          setPeerPresence(peer)
          setPresenceSynced(true)
        }
      } catch { /* Presence must never block sending or reading messages. */ }
      finally { inFlight = false }
    }
    void syncPresence()
    const interval = window.setInterval(() => void syncPresence(), 5000)
    return () => {
      disposed = true
      window.clearInterval(interval)
      stopTyping()
    }
  }, [selectedId, selected?.participantId, stopTyping])

  useEffect(() => {
    if (!selectedId) return
    const markRead = () => {
      if (document.visibilityState === "visible") void markConversationRead?.(selectedId)
    }
    window.addEventListener("focus", markRead)
    return () => window.removeEventListener("focus", markRead)
  }, [selectedId, markConversationRead])

  const messages: Message[] = useMemo(() => {
    if (allMessages.length <= windowSize) return allMessages
    return allMessages.slice(-windowSize)
  }, [allMessages, windowSize])

  // Full-history search is executed by the membership-checked, GIN-indexed server RPC.
  useEffect(() => {
    const q = messageSearchQuery.trim()
    if (!messageSearchOpen || q.length < 2 || !selectedId || !isDurableMessagingEnabled()) {
      setServerSearchResults(null); setServerSearchTotal(0); setServerSearchError(""); setServerSearchLoading(false)
      return
    }
    const controller = new AbortController()
    setServerSearchResults(null); setServerSearchTotal(0)
    setServerSearchLoading(true); setServerSearchError("")
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/search?q=${encodeURIComponent(q)}&limit=50&offset=0`, { cache: "no-store", signal: controller.signal })
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload?.ok || !Array.isArray(payload.results)) throw new Error(payload?.error || "SEARCH_UNAVAILABLE")
        const mapped: Message[] = payload.results.map((row: Record<string, unknown>) => ({
          id: String(row.id), senderId: String(row.sender_id), text: String(row.body || ""),
          createdAt: Date.parse(String(row.created_at)) || Date.now(),
          status: (row.status === "delivered" || row.status === "read" || row.status === "failed" ? row.status : "sent"),
          isEdited: Boolean(row.edited_at), editedAt: row.edited_at ? Date.parse(String(row.edited_at)) : undefined,
        }))
        if (!controller.signal.aborted) { setServerSearchResults(mapped); setServerSearchTotal(Number(payload.total) || mapped.length) }
      } catch (error) {
        if (!controller.signal.aborted) { setServerSearchResults([]); setServerSearchTotal(0); setServerSearchError(error instanceof Error ? error.message : "SEARCH_FAILED") }
      } finally { if (!controller.signal.aborted) setServerSearchLoading(false) }
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [messageSearchOpen, messageSearchQuery, selectedId])

  const visibleMessages = useMemo(() => {
    const q = messageSearchQuery.trim()
    if (!q) return messages
    if (isDurableMessagingEnabled()) return serverSearchResults || []
    const normalized = q.toLocaleLowerCase()
    return messages.filter((message) => String(message.text || "").toLocaleLowerCase().includes(normalized))
  }, [messages, messageSearchQuery, serverSearchResults])

  // Shared media is intentionally derived from the already-loaded message window.
  // A complete archive requires a paginated, membership-checked server endpoint.
  const sharedMedia = useMemo(() => messages.flatMap((message) =>
    (Array.isArray(message.mediaAttachments) ? message.mediaAttachments : []).map((media) => ({
      ...media,
      messageId: message.id,
      createdAt: message.createdAt,
    }))
  ), [messages])

  useEffect(() => {
    if (!selectedId || selected?.id !== selectedId || markedRef.current === selectedId) return
    markedRef.current = selectedId
    try { void markConversationRead?.(selectedId) } catch { /* */ }
  }, [selectedId, selected?.id, markConversationRead])

  useEffect(() => {
    if (!selectedId) return
    const id = requestAnimationFrame(() => {
      const scroller = bottomRef.current?.parentElement
      const previous = olderScrollRef.current
      if (scroller && previous) {
        scroller.scrollTop = previous.top + (scroller.scrollHeight - previous.height)
        olderScrollRef.current = null
        stickToBottomRef.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= 120
        return
      }
      if (stickToBottomRef.current) {
        bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [selectedId, messages.length])

  const openThread = useCallback((id: string) => {
    olderRequestRef.current?.abort()
    stopTyping()
    startTransition(() => {
      setSelectedId(id)
      stickToBottomRef.current = true
      // The selectedId effect restores this conversation's own draft. Do not
      // delete the previous thread's draft when switching conversations.
      setDraft("")
      setReplyToId(null)
      setReplyPreview(null)
      setMessageSearchOpen(false)
      setMessageSearchQuery("")
      setWindowSize(MESSAGE_WINDOW)
      markedRef.current = null
    })
  }, [stopTyping])

  const closeThread = useCallback(() => {
    olderRequestRef.current?.abort()
    stopTyping()
    startTransition(() => {
      setSelectedId(null)
      setReplyToId(null)
      setReplyPreview(null)
      setMessageSearchOpen(false)
      setMessageSearchQuery("")
      setWindowSize(MESSAGE_WINDOW)
    })
  }, [stopTyping])

  const scheduleMessage = useCallback(async () => {
    const text = draft.trim()
    if (!text || !selectedId || !scheduleAt || scheduleBusy) return
    const parsedAt = new Date(scheduleAt)
    if (!Number.isFinite(parsedAt.getTime()) || parsedAt.getTime() < Date.now() + 60_000 || parsedAt.getTime() > Date.now() + 30 * 24 * 60 * 60_000) {
      toastError("Choose a time at least one minute from now and within 30 days.")
      return
    }
    setScheduleBusy(true)
    try {
      const response = await fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/scheduled`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: text, scheduledAt: parsedAt.toISOString(), clientRequestId: secureUUID() }),
      })
      const result = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; durable?: boolean }
      if (!response.ok || result.ok !== true || result.durable !== true) {
        toastError(result.error === "SCHEDULED_MESSAGES_DISABLED" ? "Scheduled messages are not enabled on this deployment yet." : "The scheduled message was not saved. Your draft is safe; please retry.")
        return
      }
      setDraft("")
      setScheduleAt("")
      setSchedulePanelOpen(false)
      setStatusMsg("Message scheduled")
      window.setTimeout(() => setStatusMsg(null), 2500)
    } catch {
      toastError("Could not confirm the scheduled message. Your draft is safe; please retry.")
    } finally {
      setScheduleBusy(false)
    }
  }, [draft, selectedId, scheduleAt, scheduleBusy])

  const saveExpiryPolicy = useCallback(async (retentionSeconds: number | null) => {
    if (!selectedId || expiryBusy) return
    setExpiryBusy(true)
    setExpiryError("")
    try {
      const response = await fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/expiry`, {
        method: "PATCH", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ retentionSeconds }),
      })
      const result = await response.json().catch(() => ({})) as { ok?: boolean; durable?: boolean; error?: string; enabled?: boolean; retentionSeconds?: number | null }
      if (!response.ok || result.ok !== true || result.durable !== true) {
        setExpiryError(result.error === "ADMIN_REQUIRED" ? "Only a group owner or admin can change this policy." : result.error === "EXPIRY_FEATURE_DISABLED" ? "Disappearing messages are not enabled on this deployment yet." : "The expiry setting could not be saved.")
        return
      }
      setExpiryRetention(result.enabled ? Number(result.retentionSeconds) : null)
    } catch { setExpiryError("The expiry setting could not be confirmed. Please retry.") }
    finally { setExpiryBusy(false) }
  }, [selectedId, expiryBusy])

  useEffect(() => {
    if (!selectedId) { setScheduleFeatureAvailable(false); return }
    let active = true
    setScheduleFeatureAvailable(false)
    void fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/scheduled`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json().catch(() => ({})) as { ok?: boolean; durable?: boolean } }))
      .then(({ response, data }) => { if (active) setScheduleFeatureAvailable(response.ok && data.ok === true && data.durable === true) })
      .catch(() => { if (active) setScheduleFeatureAvailable(false) })
    return () => { active = false }
  }, [selectedId])

  useEffect(() => {
    if (!selectedId || !conversationDetailsOpen || !scheduleFeatureAvailable) { setScheduledItems([]); return }
    let active = true
    setScheduledItemsLoading(true)
    void fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/scheduled`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json().catch(() => ({})) as { ok?: boolean; items?: Array<{ id?: string; body?: string; scheduledAt?: string; status?: string }> } }))
      .then(({ response, data }) => {
        if (!active) return
        setScheduledItems(response.ok && data.ok ? (data.items || []).flatMap((item) => item.id && item.scheduledAt ? [{ id: item.id, body: String(item.body || ""), scheduledAt: item.scheduledAt, status: String(item.status || "pending") }] : []) : [])
      }).catch(() => { if (active) setScheduledItems([]) })
      .finally(() => { if (active) setScheduledItemsLoading(false) })
    return () => { active = false }
  }, [selectedId, conversationDetailsOpen, scheduleFeatureAvailable])

  const cancelScheduledMessage = useCallback(async (scheduleId: string) => {
    if (!selectedId || cancellingScheduleId) return
    setCancellingScheduleId(scheduleId)
    try {
      const response = await fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/scheduled?scheduleId=${encodeURIComponent(scheduleId)}`, { method: "DELETE", credentials: "same-origin", cache: "no-store" })
      const data = await response.json().catch(() => ({})) as { ok?: boolean }
      if (!response.ok || data.ok !== true) { toastError("The scheduled message could not be cancelled. Refresh and try again."); return }
      setScheduledItems((items) => items.filter((item) => item.id !== scheduleId))
    } catch { toastError("The scheduled message could not be cancelled. Please retry.") }
    finally { setCancellingScheduleId(null) }
  }, [selectedId, cancellingScheduleId])

  useEffect(() => {
    if (!selectedId || !conversationDetailsOpen) return
    let active = true
    setExpiryLoaded(false)
    setExpiryFeatureAvailable(false)
    setExpiryError("")
    void fetch(`/api/messaging/conversations/${encodeURIComponent(selectedId)}/expiry`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json().catch(() => ({})) as { ok?: boolean; enabled?: boolean; retentionSeconds?: number | null; error?: string } }))
      .then(({ response, data }) => {
        if (!active) return
        if (response.ok && data.ok) { setExpiryFeatureAvailable(true); setExpiryRetention(data.enabled ? Number(data.retentionSeconds) : null) }
        else if (data.error !== "EXPIRY_FEATURE_DISABLED") setExpiryError("Expiry settings are currently unavailable.")
      }).catch(() => { if (active) setExpiryError("Expiry settings are currently unavailable.") })
      .finally(() => { if (active) setExpiryLoaded(true) })
    return () => { active = false }
  }, [selectedId, conversationDetailsOpen])

  const handleSend = useCallback(async () => {
    const text = draft.trim()
    if (!text || !selectedId || sending) return
    const dedupeKey = `${selectedId}:${text}`
    const now = Date.now()
    if (lastScreenSendRef.current.key === dedupeKey && now - lastScreenSendRef.current.at < 1500) {
      return
    }
    lastScreenSendRef.current = { key: dedupeKey, at: now }
    setSending(true)
    setDraft("")
    stopTyping()
    const replyingTo = replyToId
    setReplyToId(null)
    setReplyPreview(null)
    try {
      const accepted = replyingTo
        ? await replyToMessage?.(selectedId, replyingTo, text)
        : await sendMessage?.(selectedId, text)
      if (accepted === false || accepted === undefined) {
        setDraft(text)
        if (replyingTo) {
          setReplyToId(replyingTo)
          const parent = allMessages.find((m) => m.id === replyingTo)
          setReplyPreview((parent?.text || "").slice(0, 80))
        }
        toastError(
          isOffline
            ? "You are offline. Message kept — send again when online."
            : "Message could not be delivered. If this is a community chat, open Communities and rejoin, then try again."
        )
        return
      }
      setStatusMsg(isOffline ? "Queued — will sync when online" : "Message sent")
      window.setTimeout(() => setStatusMsg(null), 2000)
      stickToBottomRef.current = true
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
      })
    } catch {
      // Restore draft and reply context so the user can retry safely.
      setDraft(text)
      if (replyingTo) {
        setReplyToId(replyingTo)
        const parent = allMessages.find((m) => m.id === replyingTo)
        setReplyPreview((parent?.text || "").slice(0, 80))
      }
      try {
        window.dispatchEvent(
          new CustomEvent("ghc:toast", {
            detail: {
              message: isOffline
                ? "You are offline. Message kept in the composer — send again when online."
                : userFacingError("FORBIDDEN", "Message couldn't be confirmed. Check your connection and try again."),
              type: "error",
            },
          })
        )
      } catch {
        /* */
      }
    } finally {
      setSending(false)
    }
  }, [draft, selectedId, sending, sendMessage, replyToMessage, replyToId, isOffline, allMessages, stopTyping])

  useEffect(() => {
    if (!messageSearchOpen) return
    const frame = requestAnimationFrame(() => messageSearchInputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [messageSearchOpen])

  useEffect(() => {
    if (!selectedId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.preventDefault()
      if (forwardingMessageId) {
        setForwardingMessageId(null)
        setForwardTargetId("")
        return
      }
      if (editingMessageId) {
        setEditingMessageId(null)
        setEditingMessageText("")
        return
      }
      if (sharedMediaOpen) {
        setSharedMediaOpen(false)
        return
      }
      if (conversationDetailsOpen) {
        setConversationDetailsOpen(false)
        return
      }
      if (messageSearchOpen) {
        setMessageSearchOpen(false)
        setMessageSearchQuery("")
        return
      }
      closeThread()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [selectedId, closeThread, messageSearchOpen, sharedMediaOpen, conversationDetailsOpen, forwardingMessageId, editingMessageId])

  const goMatches = useCallback(() => {
    if (!navigateTo("matches")) {
      try {
        window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "matches" }))
      } catch {
        /* */
      }
    }
  }, [])

  const goDiscover = useCallback(() => {
    if (!navigateTo("discover")) {
      try {
        window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "discover" }))
      } catch {
        /* */
      }
    }
  }, [])

  if (selected) {
    const isCommunity = isCommunityConversation(selected)
    const isGroup = selected.conversationType === "group" || (selected as Conversation & { kind?: string }).kind === "group"
    const canDirectCall = !isCommunity && !isGroup

    return (
      <div className="gh-world-messages gh-messages-shell relative flex h-full min-h-0 flex-col bg-background text-foreground contain-content" data-gh-experience="mainnet-run684" data-gh-design-system="v3" role="region" aria-label="Conversation thread">
        <ChatHeader
          participantName={selected.groupName || selected.participantName || "Chat"}
          participantPhoto={selected.groupPhoto || selected.participantPhoto || ""}
          isOnline={presenceSynced ? Boolean(peerPresence?.online) : Boolean(selected.online)}
          isTyping={presenceSynced ? Boolean(peerPresence?.isTyping) : Boolean(selected.isTyping)}
          lastSeenLabel={presenceSynced ? formatLastSeen(peerPresence?.lastSeenAt) : "Last seen unavailable"}
          isCommunity={isCommunity}
          isGroup={isGroup}
          onBack={closeThread}
          onSearch={() => {
            setMessageSearchOpen((open) => !open)
            setMessageSearchQuery("")
          }}
          onSharedMedia={() => setSharedMediaOpen(true)}
          onDetails={() => setConversationDetailsOpen(true)}
          onOpenProfile={canDirectCall ? () => {
            try {
              window.dispatchEvent(
                new CustomEvent("ghc:open-profile", {
                  detail: { userId: selected.participantId, name: selected.participantName },
                }),
              )
            } catch {
              /* */
            }
          } : undefined}
          onCall={
            canDirectCall
              ? () => {
                  const me = String((ghc as { profile?: { id?: string }; currentUserId?: string }).currentUserId || (ghc as { profile?: { id?: string } }).profile?.id || "")
                  const peerId = String(selected.participantId || "")
                  if (!me || !peerId) return
                  const friends = new Set((ghc.friends || []).map(String))
                  const matches = new Set((ghc.matchIds || []).map(String))
                  void startDirectCallFromThread({
                    localUserId: me,
                    peerUserId: peerId,
                    peerName: selected.participantName || "Contact",
                    peerPhoto: selected.participantPhoto,
                    conversationId: selected.id,
                    kind: "voice",
                    isFriend: friends.has(peerId),
                    isMatch: matches.has(peerId),
                    isMutualFollow: new Set(ghc.following.map((entry) => typeof entry === "string" ? entry : String(entry.userId || entry.id || ""))).has(peerId) && new Set(ghc.followers).has(peerId),
                    isBlocked: (ghc.blockedUsers || []).map(String).includes(peerId),
                  }).then((r) => {
                    if (!r.ok && r.message) {
                      try {
                        window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: r.message, type: "error" } }))
                      } catch { /* */ }
                    }
                  })
                } : undefined
          }
          onVideo={
            canDirectCall
              ? () => {
                  const me = String((ghc as { profile?: { id?: string }; currentUserId?: string }).currentUserId || (ghc as { profile?: { id?: string } }).profile?.id || "")
                  const peerId = String(selected.participantId || "")
                  if (!me || !peerId) return
                  const friends = new Set((ghc.friends || []).map(String))
                  const matches = new Set((ghc.matchIds || []).map(String))
                  void startDirectCallFromThread({
                    localUserId: me,
                    peerUserId: peerId,
                    peerName: selected.participantName || "Contact",
                    peerPhoto: selected.participantPhoto,
                    conversationId: selected.id,
                    kind: "video",
                    isFriend: friends.has(peerId),
                    isMatch: matches.has(peerId),
                    isMutualFollow: new Set(ghc.following.map((entry) => typeof entry === "string" ? entry : String(entry.userId || entry.id || ""))).has(peerId) && new Set(ghc.followers).has(peerId),
                    isBlocked: (ghc.blockedUsers || []).map(String).includes(peerId),
                  }).then((r) => {
                    if (!r.ok && r.message) {
                      try {
                        window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: r.message, type: "error" } }))
                      } catch { /* */ }
                    }
                  })
                } : undefined
          }
        />
        {forwardingMessageId ? (
          <div className="absolute inset-0 z-[68] flex items-end justify-center bg-black/45 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="gh-forward-message-title">
            <section className="w-full max-w-md rounded-2xl border border-border bg-card p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="gh-forward-message-title" className="text-sm font-bold">Forward message</h2>
                <button type="button" className="gh-hit-44 flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted" aria-label="Close forward dialog" onClick={() => { setForwardingMessageId(null); setForwardTargetId("") }}><X size={17}/></button>
              </div>
              <p className="mb-3 text-xs text-muted-foreground">Choose a conversation. The original message is sent as clearly labelled text; attachments are not copied or re-shared by this action.</p>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {conversations.filter((item) => item.id !== selectedId && !item.isArchived).slice(0, 60).map((item) => (
                  <button key={item.id} type="button" onClick={() => setForwardTargetId(item.id)} aria-pressed={forwardTargetId === item.id} className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3 text-left text-sm ${forwardTargetId === item.id ? "border-emerald-500 bg-emerald-500/10" : "border-border hover:bg-muted/50"}`}>
                    <span className="min-w-0 truncate">{item.groupName || item.participantName || "Conversation"}</span><span className="ml-2 text-xs text-muted-foreground">{forwardTargetId === item.id ? "Selected" : "Choose"}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <button type="button" disabled={!forwardTargetId || forwardingBusy} onClick={() => void forwardSelectedMessage()} className="min-h-11 flex-1 rounded-xl bg-[var(--gh-green)] px-3 text-sm font-bold text-white disabled:opacity-50">{forwardingBusy ? "Forwarding…" : "Forward"}</button>
                <button type="button" disabled={forwardingBusy} onClick={() => { setForwardingMessageId(null); setForwardTargetId("") }} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold">Cancel</button>
              </div>
            </section>
          </div>
        ) : null}
        {conversationDetailsOpen ? (
          <div className="absolute inset-0 z-[64] flex flex-col bg-background/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="gh-conversation-details-title">
            <div className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-3">
              <div className="min-w-0">
                <h2 id="gh-conversation-details-title" className="text-sm font-bold text-foreground">Conversation information</h2>
                <p className="text-[11px] text-muted-foreground">Details and available conversation actions</p>
              </div>
              <button type="button" onClick={() => setConversationDetailsOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close conversation information">
                <X size={19} />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" style={{ WebkitOverflowScrolling: "touch" }}>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <LazyImage src={selected.groupPhoto || selected.participantPhoto || "/placeholder.svg?width=80&height=80"} alt="Conversation photo" className="h-14 w-14 rounded-full object-cover" />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-foreground">{selected.groupName || selected.participantName || "Conversation"}</h3>
                    <p className="text-xs text-muted-foreground">{isCommunity ? "Community conversation" : selected.conversationType === "group" ? "Group conversation" : "Direct conversation"}</p>
                    {!isCommunity && selected.conversationType !== "group" ? <p className="text-[11px] text-muted-foreground">{presenceSynced && peerPresence?.online ? "Active now" : formatLastSeen(peerPresence?.lastSeenAt)}</p> : null}
                  </div>
                </div>
              </section>
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-foreground"><ShieldCheck size={16} /> Encryption and privacy</div>
                <p className="text-xs leading-relaxed text-muted-foreground">End-to-end encryption is not enabled yet. Message content and media metadata are server-readable. Avoid sending passwords, recovery phrases or other highly sensitive secrets in chat.</p>
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground"><Users size={16} /> Participants</div>
                <p className="text-sm text-foreground">{selected.conversationType === "group" || isCommunity ? `${Array.isArray(selected.memberIds || selected.members) ? (selected.memberIds || selected.members || []).length : 0} participant IDs available in this conversation` : "You and one other participant"}</p>
                <p className="mt-1 text-xs text-muted-foreground">Private participant details are only shown where the current conversation data provides them.</p>
                {selected.conversationType === "group" || isCommunity ? <p className="mt-2 rounded-lg bg-muted/50 px-2.5 py-2 text-[11px] text-muted-foreground">Group voice and video calls are not available yet. Voice and video calling currently supports direct one-to-one conversations only.</p> : null}
              </section>
              {!isCommunity && selected.conversationType !== "group" ? (
                <section className="rounded-2xl border border-border bg-card p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground"><Phone size={16} /> Recent calls</div>
                  {callHistory.length ? <div className="space-y-2">
                    {callHistory.map((entry) => <div key={entry.callId} className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        {entry.kind === "video" ? <Video size={15} className="shrink-0 text-muted-foreground" /> : <Phone size={15} className="shrink-0 text-muted-foreground" />}
                        <span className="truncate text-foreground">{entry.direction === "incoming" ? "Incoming" : "Outgoing"} {entry.kind === "video" ? "video" : "voice"} · {entry.reason === "rejected" ? "declined" : entry.reason === "timeout" ? "missed" : entry.reason === "busy" ? "busy" : entry.reason === "permission_denied" || entry.reason === "unsupported" || entry.reason === "network" ? "failed" : "ended"}</span>
                      </div>
                      <span className="shrink-0 text-muted-foreground">{entry.durationMs ? `${Math.floor(entry.durationMs / 60000).toString().padStart(2, "0")}:${(Math.floor(entry.durationMs / 1000) % 60).toString().padStart(2, "0")}` : "—"} · {new Date(entry.endedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</span>
                    </div>)}
                    <p className="text-[10px] text-muted-foreground">{callHistorySource === "server" ? "Synced across your signed-in devices · retained call records may expire after 30 days" : "Showing this device’s saved history while server history is unavailable"}</p>
                  </div> : <p className="text-xs text-muted-foreground">No recent calls for this conversation.</p>}
                  {!callHistory.length ? <p className="mt-2 text-[10px] text-muted-foreground">{callHistorySource === "server" ? "Synced call history is up to date." : "Server history is unavailable; device history is shown when available."}</p> : null}
                </section>
              ) : null}
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground"><Info size={16} /> Conversation activity</div>
                <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-muted-foreground">Messages currently loaded</span><strong className="text-foreground">{messages.length}</strong></div>
                <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-muted-foreground">Shared items currently loaded</span><strong className="text-foreground">{sharedMedia.length}</strong></div>
                <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-muted-foreground">Last activity</span><strong className="text-right text-foreground">{selected.lastMessageTime ? new Date(selected.lastMessageTime).toLocaleString() : "Unavailable"}</strong></div>
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground"><ShieldCheck size={16} /> Conversation preferences</div>
                {!conversationPrefs.loaded ? <p className="text-xs text-muted-foreground">Loading your saved settings…</p> : <>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0"><p className="text-sm font-semibold text-foreground">Read receipts</p><p className="text-[11px] text-muted-foreground">Let participants know when you have read messages</p></div>
                    <button type="button" role="switch" aria-checked={conversationPrefs.readReceiptsEnabled} disabled={Boolean(savingConversationPref)} onClick={() => void saveConversationPreference("readReceiptsEnabled", !conversationPrefs.readReceiptsEnabled)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${conversationPrefs.readReceiptsEnabled ? "bg-emerald-600" : "bg-muted-foreground/40"} disabled:opacity-50`} aria-label="Toggle read receipts"><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${conversationPrefs.readReceiptsEnabled ? "left-6" : "left-1"}`} /></button>
                  </div>
                  <div className="border-t border-border/70 pt-3">
                    <p className="text-sm font-semibold text-foreground">Quick reaction</p><p className="mb-2 text-[11px] text-muted-foreground">Choose the default reaction for quick message reactions</p>
                    <div className="flex flex-wrap gap-2">{["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "🎉"].map((emoji) => <button key={emoji} type="button" disabled={Boolean(savingConversationPref)} aria-pressed={conversationPrefs.quickReaction === emoji} onClick={() => void saveConversationPreference("quickReaction", emoji)} className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl ${conversationPrefs.quickReaction === emoji ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" : "border-border bg-background"}`} aria-label={`Set quick reaction ${emoji}`}>{emoji}</button>)}</div>
                  </div>
                </>}
                {conversationPrefsError ? <p role="status" className="mt-2 text-xs text-rose-600">{conversationPrefsError}</p> : null}
                <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">These controls are saved per conversation and account. A failed save is rolled back rather than shown as successful.</p>
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground"><Clock3 size={16} /> Scheduled messages</div>
                {!scheduleFeatureAvailable ? <p className="text-xs text-muted-foreground">Scheduled delivery is not enabled on this deployment.</p> : scheduledItemsLoading ? <p className="text-xs text-muted-foreground">Loading your scheduled messages…</p> : scheduledItems.length ? <div className="space-y-2">{scheduledItems.map((item) => <div key={item.id} className="rounded-xl border border-border/70 p-2.5"><p className="line-clamp-2 break-words text-xs text-foreground">{item.body}</p><div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-muted-foreground">{new Date(item.scheduledAt).toLocaleString()} · {item.status}</span><button type="button" disabled={Boolean(cancellingScheduleId) || item.status !== "pending"} onClick={() => void cancelScheduledMessage(item.id)} className="min-h-9 rounded-lg border border-border px-3 text-[11px] font-semibold disabled:opacity-40">{cancellingScheduleId === item.id ? "Cancelling…" : "Cancel"}</button></div></div>)}</div> : <p className="text-xs text-muted-foreground">No pending scheduled messages.</p>}
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground"><Clock3 size={16} /> Disappearing messages</div>
                {!expiryLoaded ? <p className="text-xs text-muted-foreground">Loading expiry policy…</p> : !expiryFeatureAvailable ? <p className="text-xs text-muted-foreground">Disappearing messages are not enabled on this deployment. These controls will appear after the reviewed database migration and expiry worker are activated.</p> : <>
                  <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">Applies to new messages after the policy is saved. Expired message text and attachment references are redacted; uploaded storage objects require separate retention cleanup.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[{ label: "Off", value: null }, { label: "1 hour", value: 3600 }, { label: "24 hours", value: 86400 }, { label: "7 days", value: 604800 }].map((option) => <button key={option.label} type="button" disabled={expiryBusy} aria-pressed={expiryRetention === option.value} onClick={() => void saveExpiryPolicy(option.value)} className={`min-h-10 rounded-xl border px-2 text-xs font-semibold ${expiryRetention === option.value ? "border-emerald-600 bg-emerald-500/10 text-foreground" : "border-border text-muted-foreground"} disabled:opacity-50`}>{option.label}</button>)}
                  </div>
                </>}
                {expiryError ? <p role="status" className="mt-2 text-xs text-rose-600">{expiryError}</p> : null}
              </section>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { setConversationDetailsOpen(false); setSharedMediaOpen(true) }} className="rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted"><Images size={16} className="mr-2 inline" />Shared media</button>
                {!isCommunity ? <button type="button" onClick={() => { setConversationDetailsOpen(false); window.dispatchEvent(new CustomEvent("ghc:open-profile", { detail: { userId: selected.participantId, name: selected.participantName } })) }} className="rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted">View profile</button> : null}
                {!isCommunity ? <button type="button" disabled={contactShareBusy} onClick={() => void shareOwnContactInSelected()} className="rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50">{contactShareBusy ? "Sharing…" : "Share my profile"}</button> : null}
                {!isCommunity && selected.conversationType !== "group" ? <button type="button" onClick={() => { setGroupTitle(`${selected.participantName || "Friends"} group`.slice(0, 80)); setGroupRequestId(secureUUID()); setGroupInviteIds([]); setGroupCreateOpen(true) }} className="rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold text-foreground hover:bg-muted">Create group from chat</button> : null}
              </div>
              {groupCreateOpen ? (
                <section className="rounded-2xl border border-emerald-300/60 bg-card p-3" aria-label="Create group from direct message">
                  <h3 className="text-sm font-bold text-foreground">Create a group</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">The person in this direct chat will receive an invitation. Additional people you select must accept before they become group members.</p>
                  <label className="mt-3 block text-[11px] font-semibold text-foreground" htmlFor="gh-group-title">Group name</label>
                  <input id="gh-group-title" value={groupTitle} onChange={(event) => setGroupTitle(event.target.value.slice(0, 80))} maxLength={80} className="mt-1 min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm" />
                  <p className="mt-3 text-[11px] font-semibold text-foreground">Invite additional people</p>
                  <div className="mt-1 max-h-44 space-y-1 overflow-y-auto">
                    {groupCandidates.map((candidate) => (
                      <label key={candidate.id} className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-foreground hover:bg-muted/60">
                        <input type="checkbox" checked={groupInviteIds.includes(candidate.id)} onChange={(event) => setGroupInviteIds((current) => event.target.checked ? [...current, candidate.id].slice(0, 19) : current.filter((id) => id !== candidate.id))} />
                        <span className="truncate">{candidate.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="button" disabled={groupCreateBusy || !groupTitle.trim()} onClick={() => void createGroupFromSelectedDm()} className="min-h-10 flex-1 rounded-xl bg-[var(--gh-green)] px-3 text-xs font-bold text-white disabled:opacity-50">{groupCreateBusy ? "Creating…" : "Create and invite"}</button>
                    <button type="button" disabled={groupCreateBusy} onClick={() => { setGroupCreateOpen(false); setGroupRequestId(""); setGroupInviteIds([]) }} className="min-h-10 rounded-xl border border-border px-3 text-xs font-semibold">Cancel</button>
                  </div>
                </section>
              ) : null}
              <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">Contact sharing sends only your public GreenHaven profile. It does not disclose private contact details or share another member’s identity without their consent.</p>
            </div>
          </div>
        ) : null}
        {sharedMediaOpen ? (
          <div className="absolute inset-0 z-[65] flex flex-col bg-background/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="gh-shared-media-title">
            <div className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-3">
              <div className="min-w-0">
                <h2 id="gh-shared-media-title" className="text-sm font-bold text-foreground">Shared media</h2>
                <p className="text-[11px] text-muted-foreground">{plural(sharedMedia.length, "item")} in the loaded conversation history</p>
              </div>
              <button type="button" onClick={() => setSharedMediaOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close shared media">
                <X size={19} />
              </button>
            </div>
            {sharedMedia.length ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-3" style={{ WebkitOverflowScrolling: "touch" }}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {sharedMedia.map((media, index) => (
                    <div key={`${media.id || media.url || "media"}-${index}`} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
                      {media.type === "image" || media.type === "gif" ? (
                        <a href={media.url} target="_blank" rel="noopener noreferrer" className="block">
                          <LazyImage src={media.thumbnail || media.url} alt={media.fileName || "Shared image"} className="aspect-square w-full object-cover" />
                        </a>
                      ) : media.type === "video" ? (
                        <video className="aspect-square w-full bg-black object-contain" controls preload="metadata" src={media.url} />
                      ) : media.type === "voice" ? (
                        <div className="flex aspect-square flex-col justify-center gap-3 p-3">
                          <div className="flex items-center gap-2 text-xs font-semibold"><AudioLines size={16} /> Voice message</div>
                          <audio controls preload="none" src={media.url} className="w-full" aria-label="Play shared voice message" />
                        </div>
                      ) : (
                        <a href={media.url} target="_blank" rel="noopener noreferrer" className="flex aspect-square flex-col items-center justify-center gap-2 p-3 text-center text-xs font-semibold text-foreground">
                          <FileText size={28} className="text-muted-foreground" />
                          <span className="line-clamp-3 break-all">{media.fileName || "Shared file"}</span>
                        </a>
                      )}
                      <p className="truncate border-t border-border px-2 py-1.5 text-[10px] text-muted-foreground">{media.fileName || media.type || "Attachment"}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Images size={34} className="mb-3 text-muted-foreground" />
                <p className="text-sm font-bold text-foreground">No shared media in this loaded history</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">Photos, videos, voice notes and files shared in messages will appear here. Older items may require loading earlier messages.</p>
              </div>
            )}
          </div>
        ) : null}
              {threadContext?.type === "marketplace_order" || threadContext?.orderId ? (
                <div className="shrink-0 border-b border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-950 dark:text-amber-100">
                  <p className="font-bold">Marketplace order chat</p>
                  <p className="opacity-90">
                    Coordinate delivery here. Payments stay in Orders / wallet — this thread is messaging only.
                    {threadContext.orderId ? ` · Order ${threadContext.orderId.slice(0, 10)}…` : ""}
                  </p>
                </div>
              ) : null}


        <div className="sr-only" role="status" aria-live="polite">
          {statusMsg || (sending ? "Sending message" : "")}
        </div>

        {messageSearchOpen ? (
          <div className="shrink-0 border-b border-border/70 bg-card px-3 py-2" role="search" aria-label="Search conversation history">
            <label htmlFor="gh-message-search" className="sr-only">Search recent messages</label>
            <div className="flex items-center gap-2">
              <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              <GHCSearchField
                ref={messageSearchInputRef}
                id="gh-message-search"
                
                value={messageSearchQuery}
                onChange={(event) => setMessageSearchQuery(event.target.value.slice(0, 120))}
                onKeyDown={(event) => {
                  if (event.key !== "Escape") return
                  event.preventDefault()
                  event.stopPropagation()
                  if (messageSearchQuery) setMessageSearchQuery("")
                  else setMessageSearchOpen(false)
                }}
                enterKeyHint="search"
                aria-describedby="gh-message-search-hint"
                placeholder="Search entire conversation…"
                maxLength={120}
                className="min-h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                autoComplete="off"
              />
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground" aria-live="polite">
                {messageSearchQuery.trim() ? (serverSearchLoading ? "Searching…" : `${serverSearchTotal} found`) : `${messages.length} loaded`}
              </span>
              <button type="button" onClick={() => { setMessageSearchOpen(false); setMessageSearchQuery("") }} className="gh-hit-44 min-h-9 min-w-9 rounded-lg text-muted-foreground hover:bg-muted" aria-label="Close message search">×</button>
            </div>
            <p id="gh-message-search-hint" className="mt-1 pl-6 text-[10px] text-muted-foreground">Searches indexed message history on the server. Results are limited to this conversation.</p>{serverSearchError ? <p className="mt-1 pl-6 text-[10px] text-destructive" role="alert">Search unavailable: {serverSearchError}</p> : null}
          </div>
        ) : null}

        {isOffline ? (
          <div
            className="mx-3 mt-2 rounded-[1.25rem] border border-amber-200/80 bg-amber-50/90 px-3.5 py-2 text-[11px] leading-snug text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
            role="status"
          >
            You are offline. Reconnect before sending new messages. Your unsent draft stays in the composer.
          </div>
        ) : null}

        <div
          className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3 contain-paint"
          role="log"
          aria-label={isCommunity ? "Community chat messages" : "Conversation messages"}
          aria-relevant="additions"
          onScroll={(event) => {
            const el = event.currentTarget
            stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 120
          }}
          style={{ WebkitOverflowScrolling: "touch", contentVisibility: "auto" }}
        >
          {allMessages.length > windowSize ? (
            <button type="button" onClick={() => setWindowSize((w) => Math.min(allMessages.length, w + WINDOW_STEP))} className="mx-auto mb-2 block rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
              Show earlier loaded messages ({allMessages.length - windowSize} more)
            </button>
          ) : olderHasMore ? (
            <div className="mb-2 flex flex-col items-center gap-1.5">
              <button type="button" onClick={() => void fetchOlderMessages()} disabled={olderLoading} className="rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground disabled:opacity-60">
                {olderLoading ? "Loading earlier messages…" : "Load earlier messages"}
              </button>
              {olderError ? <p className="text-[11px] text-destructive" role="alert">{olderError}</p> : null}
            </div>
          ) : null}
          {visibleMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
                <MessageCircle size={28} className="text-emerald-600" />
              </div>
              <p className="text-[14px] font-bold text-foreground">{messageSearchQuery.trim() ? "No matching messages" : "No messages yet"}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {messageSearchQuery.trim()
                  ? "Try another word or clear your search."
                  : isCommunity
                    ? "Be the first to say hello in this community chat."
                    : `Say hello to ${selected.participantName || "them"}.`}
              </p>
            </div>
          ) : (
            visibleMessages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                quickReaction={conversationPrefs.quickReaction}
                isSentByCurrentUser={
                  msg.senderId === IdentityService.getCurrentUserId() || msg.senderId === "current-user" || Boolean((msg as { isOwn?: boolean }).isOwn)
                }
                onReply={(id) => {
                  setReplyToId(id)
                  setReplyPreview((msg.text || "").slice(0, 80))
                }}
                onEdit={(id) => {
                  const target = allMessages.find((item) => item.id === id)
                  const viewerId = IdentityService.getCurrentUserId()
                  if (!target || (target.senderId !== viewerId && target.senderId !== "current-user" && !(target as Message & { isOwn?: boolean }).isOwn) || target.isDeleted || target.isDeletedForEveryone) return
                  setEditingMessageId(id)
                  setEditingMessageText(target.text || "")
                }}
                onForward={(id) => { setForwardingMessageId(id); setForwardTargetId("") }}
                onReact={(id, emoji) => {
                  if (!selectedId || !addMessageReaction) return
                  void addMessageReaction(selectedId, id, emoji).catch(() => toastError("Reaction could not be saved. Please retry."))
                }}
                onPin={(id, pinned) => {
                  if (!selectedId) return
                  const action = pinned ? pinMessage : unpinMessage
                  void action?.(selectedId, id).catch(() => toastError("Message pin could not be updated."))
                }}
                onReport={(id) => {
                  if (!reportContent) { toastError("Reporting is temporarily unavailable."); return }
                  void reportContent("message", id, "inappropriate").catch(() => toastError("Report could not be submitted. Please retry."))
                }}
                onCopy={(text) => {
                  try {
                    void navigator.clipboard?.writeText(text)
                    setStatusMsg("Copied")
                    window.setTimeout(() => setStatusMsg(null), 1500)
                  } catch {
                    /* */
                  }
                }}
                onDelete={(id, forEveryone) => {
                  void deleteMessage?.(selectedId!, id, Boolean(forEveryone))
                }}
                onRetry={
                  msg.status === "failed"
                    ? () => {
                        if (!msg.text || !selectedId || sending) return
                        void (async () => {
                          setSending(true)
                          setStatusMsg("Retrying…")
                          try {
                            const accepted = await sendMessage?.(selectedId, msg.text, msg.replyTo)
                            if (accepted) {
                              setStatusMsg("Sent")
                              window.setTimeout(() => setStatusMsg(null), 1500)
                            } else {
                              // Never overwrite a message the person is composing while the retry ran.
                              setDraft((current) => (current.trim() ? current : msg.text))
                              setStatusMsg("Retry not confirmed — edit and send again")
                              window.setTimeout(() => setStatusMsg(null), 2500)
                            }
                          } catch {
                            setDraft((current) => (current.trim() ? current : msg.text))
                            setStatusMsg("Retry failed — edit and send again")
                            window.setTimeout(() => setStatusMsg(null), 2500)
                          } finally {
                            setSending(false)
                          }
                        })()
                      }
                    : undefined
                }
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="shrink-0 border-t border-border/60 bg-background px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {replyToId ? (
            <div className="mb-2 flex items-start gap-2 rounded-xl border border-border/60 bg-muted/40 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Replying</p>
                <p className="truncate text-[12px] text-foreground">{replyPreview || "Message"}</p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
                onClick={() => {
                  setReplyToId(null)
                  setReplyPreview(null)
                }}
                aria-label="Cancel reply"
              >
                Cancel
              </button>
            </div>
          ) : null}
          {selected.isMuted ? (
            <p className="mb-2 rounded-xl border border-border/50 bg-muted/30 px-3 py-1.5 text-[11px] text-muted-foreground">
              This conversation is muted — you still receive messages here; notifications stay quiet.
            </p>
          ) : null}
          {pendingMediaRetries.some((item) => item.conversationId === selectedId) ? (
            <div className="mb-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3" role="status" aria-live="polite">
              <div className="mb-2 text-xs font-medium">Some uploaded attachments still need to be sent</div>
              <div className="space-y-2">
                {pendingMediaRetries.filter((item) => item.conversationId === selectedId).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 flex-1 truncate">{item.fileName}</span>
                    <button
                      type="button"
                      className="min-h-11 shrink-0 rounded-lg border border-border px-3 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      disabled={retryingMediaId === item.id || typeof sendMediaMessage !== "function"}
                      onClick={() => {
                        if (retryingMediaId) return
                        setRetryingMediaId(item.id)
                        void sendMediaMessage(item.conversationId, item.url, item.kind, item.fileName, item.id)
                          .then((sent) => {
                            if (sent) setPendingMediaRetries((current) => current.filter((entry) => entry.id !== item.id))
                            else setStatusMsg("Attachment send was not confirmed. You can retry again.")
                          })
                          .catch(() => setStatusMsg("Attachment send failed. You can retry again."))
                          .finally(() => setRetryingMediaId(null))
                      }}
                    >
                      {retryingMediaId === item.id ? "Retrying…" : "Retry send"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {editingMessageId ? (
            <div className="mb-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3" role="group" aria-label="Edit message">
              <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold">Edit message</p><button type="button" className="text-xs font-semibold text-muted-foreground" onClick={() => { setEditingMessageId(null); setEditingMessageText("") }}>Cancel</button></div>
              <textarea value={editingMessageText} onChange={(event) => setEditingMessageText(event.target.value.slice(0, 8000))} maxLength={8000} rows={3} aria-label="Edited message text" className="w-full resize-y rounded-lg border border-border bg-background p-2 text-sm"/>
              <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] text-muted-foreground">{editingMessageText.length}/8000 · Edit history is recorded by the server</span><button type="button" disabled={savingMessageEdit || !editingMessageText.trim()} onClick={() => void saveMessageEdit()} className="min-h-9 rounded-lg bg-[var(--gh-green)] px-3 text-xs font-bold text-white disabled:opacity-50">{savingMessageEdit ? "Saving…" : "Save edit"}</button></div>
            </div>
          ) : null}
          {schedulePanelOpen ? (
            <div className="mb-2 rounded-xl border border-border bg-card p-3" role="group" aria-label="Schedule message">
              <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold">Schedule message</p><button type="button" className="min-h-9 px-2 text-xs font-semibold text-muted-foreground" onClick={() => setSchedulePanelOpen(false)}>Close</button></div>
              <label htmlFor="gh-scheduled-message-at" className="mb-1 block text-[11px] font-medium text-muted-foreground">Delivery date and time</label>
              <input id="gh-scheduled-message-at" type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} min={new Date(Date.now() + 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)} max={new Date(Date.now() + 30 * 24 * 60 * 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)} className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" />
              <div className="mt-2 flex items-center justify-between gap-2"><p className="text-[10px] text-muted-foreground">Text only · up to 30 days ahead · delivery rechecks permissions</p><button type="button" disabled={scheduleBusy || !draft.trim() || !scheduleAt} onClick={() => void scheduleMessage()} className="min-h-10 rounded-xl bg-[var(--gh-green)] px-4 text-xs font-bold text-white disabled:opacity-50">{scheduleBusy ? "Scheduling…" : "Schedule"}</button></div>
            </div>
          ) : null}
          {scheduleFeatureAvailable ? <div className="mb-1 flex justify-end"><button type="button" disabled={!draft.trim() || isOffline} onClick={() => { setScheduleAt(""); setSchedulePanelOpen((value) => !value) }} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted disabled:opacity-40" aria-expanded={schedulePanelOpen}><Clock3 size={14} /> Schedule message</button></div> : null}
          <MessageInput
            messageText={draft}
            onMessageChange={handleDraftChange}
            onSendMessage={() => void handleSend()}
            onEmojiClick={() => {
              /* MessageInput owns the emoji sheet */
            }}
            onAttachmentClick={() => {
              if (typeof sendMediaMessage !== "function") {
                toastError("Attachments are temporarily unavailable. Your message draft is safe; please try again shortly.")
                return
              }
              try {
                const input = document.createElement("input")
                input.type = "file"
                input.accept = "image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm,audio/flac,application/pdf,.jpg,.jpeg,.png,.webp,.gif,.avif,.mp4,.webm,.mov,.mp3,.m4a,.aac,.ogg,.wav,.flac,.pdf"
                input.multiple = true
                input.onchange = async () => {
                  const files = Array.from(input.files || []).slice(0, 4)
                  if (!files.length || !selectedId) return
                  try {
                    const { uploadDurableMedia, mediaUploadErrorMessage } = await import("@/lib/media/upload-client")
                    const failedFiles: string[] = []
                    for (const file of files) {
                      try {
                        const kind = file.type.startsWith("image/")
                          ? "image"
                          : file.type.startsWith("video/")
                            ? "video"
                            : file.type.startsWith("audio/")
                              ? "voice"
                              : "file"
                        const up = await uploadDurableMedia(file, {
                          category: file.type.startsWith("image/")
                            ? "images"
                            : file.type.startsWith("video/")
                              ? "videos"
                              : file.type.startsWith("audio/")
                                ? "audio"
                                : "documents",
                          onProgress: (label) => {
                            try {
                              window.dispatchEvent(
                                new CustomEvent("ghc:toast", {
                                  detail: { message: String(label || `Uploading ${file.name}…`), type: "info" },
                                })
                              )
                            } catch { /* */ }
                          },
                        })
                        if (!up.ok || !("url" in up && up.url)) {
                          failedFiles.push(file.name)
                          const failMsg = !up.ok ? mediaUploadErrorMessage(up) : "Upload failed"
                          window.dispatchEvent(new CustomEvent("ghc:toast", {
                            detail: { message: `${file.name}: ${failMsg}`, type: "error" },
                          }))
                          continue
                        }
                        // A durable upload is not a delivered message. Require the
                        // message sender and surface send failures separately.
                        if (typeof sendMediaMessage !== "function") {
                          failedFiles.push(file.name)
                          window.dispatchEvent(new CustomEvent("ghc:toast", {
                            detail: { message: `${file.name} uploaded but could not be sent. Please retry from this conversation.`, type: "error" },
                          }))
                          continue
                        }
                        const retryMessageId = secureUUID()
                        const sent = await sendMediaMessage(selectedId, up.url, kind as "image" | "video" | "file" | "voice", file.name, retryMessageId)
                        if (!sent) {
                          setPendingMediaRetries((current) => [...current.filter((item) => !(item.conversationId === selectedId && item.url === up.url)), {
                            id: retryMessageId,
                            conversationId: selectedId,
                            url: up.url,
                            kind: kind as "image" | "video" | "file" | "voice",
                            fileName: file.name,
                            createdAt: Date.now(),
                          }])
                          failedFiles.push(file.name)
                        }
                      } catch {
                        failedFiles.push(file.name)
                        window.dispatchEvent(new CustomEvent("ghc:toast", {
                          detail: { message: `${file.name} could not be completed. Other attachments will continue.`, type: "error" },
                        }))
                      }
                    }
                    if (failedFiles.length) {
                      setStatusMsg(`${failedFiles.length} attachment${failedFiles.length === 1 ? "" : "s"} need attention`)
                      window.setTimeout(() => setStatusMsg(null), 3000)
                    }
                  } catch {
                    try {
                      window.dispatchEvent(
                        new CustomEvent("ghc:toast", {
                          detail: { message: "Could not attach media", type: "error" },
                        })
                      )
                    } catch { /* */ }
                  }
                }
                input.click()
              } catch { /* */ }
            }}
            onVoiceNote={
              !selectedId || sending
                ? undefined
                : () => {
                    if (!isVoiceNoteSupported()) {
                      try {
                        window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "Voice notes are not supported on this device.", type: "error" } }))
                      } catch { /* */ }
                      return
                    }
                    void (async () => {
                      const result = await recordVoiceNote({ maxMs: 60_000 })
                      if (!result.ok) {
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: result.message, type: "error" } }))
                        } catch { /* */ }
                        return
                      }
                      try {
                        const { uploadDurableMedia } = await import("@/lib/media/upload-client")
                        const file = new File([result.blob], `voice-${Date.now()}.webm`, { type: result.mimeType })
                        const up = await uploadDurableMedia(file, { category: "audio" })
                        if (!up.ok) {
                          window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: up.userMessage || "Voice note upload failed.", type: "error" } }))
                          return
                        }
                        // Deliver the uploaded audio through the same durable attachment path as other files.
                        // The message bubble itself reports sending / sent / failed; no success is claimed here.
                        if (typeof sendMediaMessage !== "function" || !selectedId || !("url" in up && up.url)) {
                          window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: "Voice note uploaded but could not be sent. Please try again.", type: "error" } }))
                          return
                        }
                        const retryMessageId = secureUUID()
                        const sent = await sendMediaMessage(selectedId, up.url, "voice", file.name, retryMessageId)
                        if (!sent) {
                          setPendingMediaRetries((current) => [...current.filter((item) => !(item.conversationId === selectedId && item.url === up.url)), {
                            id: retryMessageId,
                            conversationId: selectedId,
                            url: up.url,
                            kind: "voice",
                            fileName: file.name,
                            createdAt: Date.now(),
                          }])
                        }
                      } catch (err) {
                        const msg = err instanceof Error ? err.message : "Voice note failed"
                        try {
                          window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: msg, type: "error" } }))
                        } catch { /* */ }
                      }
                    })()
                  }
            }
            disabled={sending}
          />

        </div>
      </div>
    )
  }

  const filters: { id: InboxFilter; label: string; count?: number }[] = [
    { id: "all", label: msg("all") },
    { id: "dms", label: msg("directMessages") },
    { id: "groups", label: "Groups", count: groupConversationCount },
    { id: "unread", label: msg("unread"), count: unreadCount },
    { id: "requests", label: msg("requests"), count: requestCount },
    { id: "communities", label: msg("communities") },
    { id: "archived", label: "Archived", count: archivedCount },
  ]


  return (
    <div className="gh-world-messages gh-world-inbox flex h-full min-h-0 flex-col bg-background text-foreground contain-content" data-gh-design-system="v3" data-gh-module="messages" data-gh-experience="mainnet-run684" role="region" aria-label={msg("messagesTitle")}>
      {isOffline ? (
        <div className="px-3 pt-2" role="status">
          <p className="rounded-[1.25rem] border border-amber-200/80 bg-amber-50/90 px-3.5 py-2 text-xs leading-snug text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            {msg("offlineNotice")}
          </p>
        </div>
      ) : null}
      <header data-gh-section-header="messages" className="gh-experience-section-header gh-experience-section-header--messages shrink-0 border-b border-border/50 bg-card px-3 pb-1 pt-[max(0.2rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="gh-type-title text-[15px] font-bold leading-tight tracking-tight text-foreground sm:text-lg">{msg("messagesTitle")}</h1>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
              {msg("messagesSubtitle")}
            </p>
          </div>
          {unreadCount > 0 ? (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--gh-green)] px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums shadow-sm">
                {unreadCount} new
              </span>
              <button
                type="button"
                className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted"
                onClick={() => {
                  try {
                    const list = Array.isArray(conversations) ? conversations : []
                    for (const c of list) {
                      const id = c?.id
                      if (!id) continue
                      const unread = Boolean(c.unread) || Number(c.unreadCount || 0) > 0
                      if (unread && typeof markConversationRead === "function") {
                        void markConversationRead(id)
                      }
                    }
                    setStatusMsg?.("Inbox marked read")
                    window.setTimeout(() => setStatusMsg?.(null), 1600)
                  } catch { /* */ }
                }}
                aria-label={msg("markAllRead")}
              >
                {msg("markAllRead")}
              </button>
            </div>
          ) : null}
        </div>
        <div className="mt-2">
          <ConversationSearchBar searchQuery={query} onSearchChange={(value) => setQuery(value.slice(0, 120))} />
        </div>

        <div
          className="mt-2 flex min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Inbox filters"
          onKeyDown={(e) => {
            const order: InboxFilter[] = ["all", "dms", "groups", "unread", "requests", "communities", "archived"]
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
            e.preventDefault()
            const idx = order.indexOf(filter)
            if (idx < 0) return
            let next = idx
            if (e.key === "ArrowRight") next = (idx + 1) % order.length
            if (e.key === "ArrowLeft") next = (idx - 1 + order.length) % order.length
            if (e.key === "Home") next = 0
            if (e.key === "End") next = order.length - 1
            setFilter(order[next])
            filterTabRefs.current[order[next]]?.focus()
          }}
        >
          {filters.map((f) => {
            const FilterIcon = f.id === "all" ? Inbox
              : f.id === "dms" ? UserRound
              : f.id === "groups" ? Users
              : f.id === "unread" ? MailOpen
              : f.id === "requests" ? UserPlus
              : f.id === "communities" ? Users : Archive
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                id={`gh-messages-filter-${f.id}`}
                aria-controls="gh-messages-inbox-panel"
                aria-selected={filter === f.id}
                aria-label={`${f.label}${typeof f.count === "number" && f.count > 0 ? `, ${f.count}` : ""}`}
                tabIndex={filter === f.id ? 0 : -1}
                ref={(node) => { filterTabRefs.current[f.id] = node }}
                onClick={() => setFilter(f.id)}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
                  filter === f.id
                    ? "border-emerald-700/20 bg-[var(--gh-green)] text-white"
                    : "border-border/60 bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <FilterIcon size={13} aria-hidden />
                <span>{f.label}</span>
                {typeof f.count === "number" && f.count > 0 ? (
                  <span className={`min-w-[1rem] rounded-full px-1 text-center text-[10px] tabular-nums ${filter === f.id ? "bg-white/20 text-white" : "bg-muted text-foreground"}`}>
                    {f.count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        <FilterSummary
          className="mt-1"
          items={[
            ...(filter !== "all" ? [{ id: "inbox", label: `Inbox: ${filter}`, onRemove: () => setFilter("all") }] : []),
            ...(query.trim() ? [{ id: "query", label: `Search: ${query.trim()}`, onRemove: () => setQuery("") }] : []),
          ]}
          onClearAll={() => { setFilter("all"); setQuery("") }}
          ariaLabel="Active message filters"
        />
      </header>

      <div
        id="gh-messages-inbox-panel"
        role="tabpanel"
        aria-labelledby={`gh-messages-filter-${filter}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2"
        style={{ WebkitOverflowScrolling: "touch" }}
        onTouchStart={(e) => {
          pullStartYRef.current = e.currentTarget.scrollTop <= 0 ? e.touches[0]?.clientY ?? null : null
        }}
        onTouchCancel={() => { pullStartYRef.current = null }}
        onTouchEnd={(e) => {
          const start = pullStartYRef.current
          pullStartYRef.current = null
          if (start == null || e.currentTarget.scrollTop > 0 || inboxRefreshing) return
          const dy = (e.changedTouches[0]?.clientY || 0) - start
          if (dy < 72) return
          setInboxRefreshing(true)
          void (async () => {
            try {
              await refreshConversations()
            } catch { /* transient inbox refresh failure */ }
            try {
              window.dispatchEvent(new CustomEvent("ghc:messages-refresh", { detail: { reason: "pull" } }))
            } catch { /* */ }
            setInboxRefreshing(false)
          })()
        }}
      >
        <section className="mx-3 mb-2 mt-2 flex min-w-0 items-center gap-2 rounded-xl border border-border/50 bg-card px-2.5 py-2" aria-label="Relationship action centre">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" aria-hidden="true">
            {relationshipOutcome.tone === "attention" ? <MessageCircle size={14} /> : relationshipOutcome.tone === "progress" ? <Sparkles size={14} /> : <ShieldCheck size={14} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-foreground">{relationshipOutcome.title}</p>
            <p className="truncate text-[10px] text-muted-foreground">{relationshipOutcome.detail}</p>
          </div>
          <button type="button" onClick={() => relationshipOutcome.action === "requests" ? setFilter("requests") : relationshipOutcome.action === "unread" ? setFilter("unread") : relationshipOutcome.action === "communities" ? setFilter("communities") : navigateTo("discover")} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-2 text-[10px] font-bold text-emerald-700 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-emerald-300 dark:hover:bg-emerald-950/50">
            {relationshipOutcome.actionLabel}<ArrowRight size={11} aria-hidden />
          </button>
        </section>
        <GroupInvitesPanel />
        {inboxRefreshing ? (
          <p className="px-3 py-1.5 text-center text-[11px] font-medium text-muted-foreground">Refreshing inbox…</p>
        ) : null}
        {list.length === 0 ? (
          queryDebounced.trim() ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Search size={28} className="mb-3 text-muted-foreground" aria-hidden="true" />
              <p className="text-[14px] font-bold">No conversations found</p>
              <p className="mt-1 max-w-xs text-[12px] text-muted-foreground">Try another name or message phrase, or clear your search to see the inbox again.</p>
              <button type="button" onClick={() => setQuery("")} className="mt-3 rounded-full border border-border bg-card px-4 py-2 text-[12px] font-bold text-foreground">Clear search</button>
            </div>
          ) : filter === "archived" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-[14px] font-bold">No archived conversations</p>
              <p className="mt-1 max-w-xs text-[12px] text-muted-foreground">Conversations you archive will stay here until you restore them.</p>
              <button type="button" onClick={() => setFilter("all")} className="mt-3 rounded-full border border-border bg-card px-4 py-2 text-[12px] font-bold text-foreground shadow-sm">Back to inbox</button>
            </div>
          ) : filter === "unread" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-[14px] font-bold">All caught up</p>
              <p className="mt-1 text-[12px] text-muted-foreground">No unread conversations.</p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-3 rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white shadow-sm"
              >
                View all chats
              </button>
            </div>
          ) : filter === "requests" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-[14px] font-bold">No message requests</p>
              <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
                New conversations from people outside your accepted network will stay separated here so your main inbox remains focused.
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-3 rounded-full border border-border bg-card px-4 py-2 text-[12px] font-bold text-foreground shadow-sm"
              >
                Back to inbox
              </button>
            </div>
          ) : filter === "dms" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-[14px] font-bold">No direct messages yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Find people on Discover or Matches, then start a chat.
              </p>
              <button
                type="button"
                onClick={() => navigateTo("discover")}
                className="mt-3 rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white shadow-sm"
              >
                Discover people
              </button>
            </div>
          ) : filter === "groups" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <Users size={28} className="mb-3 text-muted-foreground" aria-hidden="true" />
              <p className="text-[14px] font-bold">No group conversations yet</p>
              <p className="mt-1 max-w-xs text-[12px] text-muted-foreground">Create a private group from your inbox when you are ready to coordinate with several people.</p>
              <button type="button" onClick={() => setGroupCreateOpen(true)} className="mt-3 rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white">Create a group</button>
            </div>
          ) : filter === "communities" ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-[14px] font-bold">No community chats yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Join a community, then open Chat from the community hub.
              </p>
              <button
                type="button"
                onClick={() => navigateTo("communities")}
                className="mt-3 rounded-full bg-[var(--gh-green)] px-4 py-2 text-[12px] font-bold text-white shadow-sm"
              >
                Browse communities
              </button>
            </div>
          ) : (
            <EmptyMessagesState
              onNavigateToMatches={goMatches}
              onNavigateToFind={goDiscover}
              hasMatches={Array.isArray(ghc.matches) && ghc.matches.length > 0}
              hasConnections={Array.isArray(ghc.friends) && ghc.friends.length > 0}
            />
          )
        ) : (
          <>
          <p className="px-3 pb-1 text-[11px] font-medium text-muted-foreground" aria-live="polite">
            {list.length} conversation{list.length === 1 ? "" : "s"}
            {queryDebounced.trim() ? " matching search" : ""}
            {requestCount > 0 && filter === "all" ? ` · ${requestCount} request${requestCount === 1 ? "" : "s"}` : ""}
          </p>
          <ul className="contain-content" role="list" aria-label="Conversations">
            {list.map((c) => (
              <li key={c.id} className="content-visibility-auto" style={{ contentVisibility: "auto", containIntrinsicSize: "72px" }}>
                <ConversationItem
                  conversation={c}
                  isSelected={false}
                  onClick={() => openThread(c.id)}
                  onPin={ghc.pinConversation}
                  onArchive={ghc.archiveConversation}
                  onMute={ghc.muteConversation}
                  onOpenProfile={() => {
                    if (isCommunityConversation(c) || c.conversationType === "group" || (c as Conversation & { kind?: string }).kind === "group") return
                    try {
                      window.dispatchEvent(
                        new CustomEvent("ghc:open-profile", {
                          detail: { userId: c.participantId, name: c.participantName },
                        }),
                      )
                    } catch {
                      /* */
                    }
                  }}
                />
              </li>
            ))}
          </ul>
          </>
        )}
      </div>
    </div>
  )
}

export default memo(MessageScreen)
