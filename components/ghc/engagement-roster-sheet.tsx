"use client"

import { DurableImage } from "./durable-image"
/**
 * Long-press / open roster of users who liked, voted, or viewed content.
 * Data is server-authoritative; owner-gated lists may return FORBIDDEN.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { X, Users } from "lucide-react"
import {
  socialListPostReactions,
  socialListPostVotes,
  socialListPostViewers,
  socialListStoryViewers,
} from "@/lib/social/client"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"

export type RosterKind = "likes" | "reactions" | "curators" | "upvotes" | "downvotes" | "viewers" | "story_viewers"

type RosterUser = {
  userId: string
  displayName: string
  avatarUrl?: string
  subtitle?: string
}

interface EngagementRosterSheetProps {
  open: boolean
  onClose: () => void
  kind: RosterKind
  postId?: string
  storyId?: string
  title?: string
}

function kindTitle(kind: RosterKind): string {
  switch (kind) {
    case "likes":
      return "Likes"
    case "reactions":
      return "Reactions"
    case "curators":
      return "Curators"
    case "upvotes":
      return "Upvotes"
    case "downvotes":
      return "Downvotes"
    case "viewers":
      return "Viewers"
    case "story_viewers":
      return "Story viewers"
    default:
      return "People"
  }
}

export function EngagementRosterSheet({
  open,
  onClose,
  kind,
  postId,
  storyId,
  title,
}: EngagementRosterSheetProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<RosterUser[]>([])
  const [durable, setDurable] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [nextOffset, setNextOffset] = useState(0)
  const requestRef = useRef(0)

  const loadPage = useCallback(async (offset: number, append: boolean) => {
    const requestId = ++requestRef.current
    setLoading(true)
    setError(null)
    if (!append) {
      setUsers([])
      setHasMore(false)
      setNextOffset(0)
    }
    try {
      let res: {
        ok: boolean
        durable: boolean
        users: Array<Record<string, unknown>>
        hasMore?: boolean
        nextOffset?: number
        error?: string
      }
      if (kind === "likes" && postId) {
        res = await socialListPostReactions(postId, "like", 50, offset)
      } else if (kind === "reactions" && postId) {
        res = await socialListPostReactions(postId, "", 50, offset)
      } else if (kind === "curators" && postId) {
        res = await socialListPostVotes(postId, undefined, 50, offset)
      } else if (kind === "upvotes" && postId) {
        res = await socialListPostVotes(postId, "upvote", 50, offset)
      } else if (kind === "downvotes" && postId) {
        res = await socialListPostVotes(postId, "downvote", 50, offset)
      } else if (kind === "viewers" && postId) {
        res = await socialListPostViewers(postId, 50, offset)
      } else if (kind === "story_viewers" && storyId) {
        const story = await socialListStoryViewers(storyId)
        res = { ...story, hasMore: false, nextOffset: 0 }
      } else {
        setError("Missing content id")
        return
      }
      if (requestId !== requestRef.current) return
      if (!res.ok) {
        setError(res.error === "FORBIDDEN"
          ? "Only the content owner can see this list"
          : res.error || "Could not load list")
        setDurable(Boolean(res.durable))
        return
      }
      setDurable(Boolean(res.durable))
      const pageUsers = res.users.map((u) => ({
        userId: String(u.userId || ""),
        displayName: String(u.displayName || "Member"),
        avatarUrl: u.avatarUrl ? String(u.avatarUrl) : undefined,
        subtitle: u.choice
          ? (String(u.choice) === "upvote" ? "Curated · Upvote" : String(u.choice) === "downvote" ? "Curated · Downvote" : String(u.choice))
          : u.reaction ? String(u.reaction)
            : u.lastViewedAt || u.viewedAt ? "Viewed" : undefined,
      })).filter((u) => u.userId)
      setUsers((current) => append
        ? [...current, ...pageUsers.filter((u) => !current.some((existing) => existing.userId === u.userId))]
        : pageUsers)
      setHasMore(Boolean(res.hasMore))
      setNextOffset(Number(res.nextOffset ?? offset + pageUsers.length))
    } catch {
      if (requestId === requestRef.current) setError("Network error")
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [kind, postId, storyId])

  useEffect(() => {
    if (!open) return
    void loadPage(0, false)
    return () => { requestRef.current += 1 }
  }, [open, loadPage])

  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose)
  if (!open) return null

  return (
    <div ref={dialogRef} tabIndex={-1}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || kindTitle(kind)}
      onClick={onClose}
    >
      <div
        className="flex max-h-[70dvh] w-full max-w-md flex-col rounded-t-2xl bg-background shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-bold text-foreground">{title || kindTitle(kind)}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {loading && users.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">Loading…</p>
          ) : error && users.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">{error}</p>
          ) : users.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {durable ? "No one here yet" : "List unavailable until server sync is ready"}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {users.map((u) => (
                <li
                  key={u.userId}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/60"
                >
                                    <DurableImage
                    src={u.avatarUrl || "/placeholder.svg?width=40&height=40"}
                    alt=""
                    className="h-9 w-9 rounded-full object-cover bg-muted"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{u.displayName}</p>
                    {u.subtitle ? (
                      <p className="truncate text-[11px] text-muted-foreground">{u.subtitle}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {error && users.length > 0 ? (
            <p role="status" className="px-3 py-2 text-center text-xs text-destructive">{error}</p>
          ) : null}
          {hasMore || error ? (
            <div className="flex justify-center px-3 py-3">
              <button type="button" onClick={() => void loadPage(users.length > 0 ? nextOffset : 0, users.length > 0)} disabled={loading}
                className="min-h-10 rounded-full border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">
                {loading ? "Loading…" : error ? "Try again" : "Load more"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
