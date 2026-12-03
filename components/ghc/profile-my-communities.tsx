"use client"

/**
 * Profile owner — confirmed Community memberships from the existing conversation
 * membership authority. This is a projection only: it never creates membership,
 * joins Community Chat, or treats local storage as proof of membership.
 */

import { useMemo, useState } from "react"
import { listMyCommunitiesForHome } from "@/lib/domains/adapters/my-communities-home"
import type { CommunityRowLike } from "@/lib/domains/adapters/community-membership-adapter"
import type { CommunitySummary } from "@/lib/domains/contracts/communities"
import { membershipStateLabel } from "@/lib/domains/contracts/communities"
import { LazyImage } from "./lazy-image"

const INITIAL_VISIBLE_COMMUNITIES = 6
const MAX_PROFILE_COMMUNITIES = 50

function toCommunityRows(value: unknown): CommunityRowLike[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 1000).filter((item): item is CommunityRowLike => {
    if (!item || typeof item !== "object") return false
    const row = item as Record<string, unknown>
    return typeof row.id === "string"
      && row.id.trim().length > 0
      && row.id.trim().length <= 180
      && !/[\u0000-\u001f\u007f]/.test(row.id)
  })
}

export function ProfileMyCommunities({
  conversations,
  viewerId,
  loading = false,
  onOpenCommunity,
}: {
  conversations: unknown[] | undefined
  viewerId: string
  loading?: boolean
  onOpenCommunity?: (communityId: string) => void
}) {
  const [expandedForViewer, setExpandedForViewer] = useState<string | null>(null)
  const normalizedViewerId = String(viewerId || "").trim().slice(0, 180)
  const showAll = Boolean(normalizedViewerId && expandedForViewer === normalizedViewerId)
  const rows = useMemo(() => toCommunityRows(conversations), [conversations])
  const items = useMemo<CommunitySummary[]>(() => {
    if (!normalizedViewerId || /[\u0000-\u001f\u007f]/.test(normalizedViewerId) || loading || conversations === undefined) return []
    return listMyCommunitiesForHome(rows, normalizedViewerId, { limit: MAX_PROFILE_COMMUNITIES })
  }, [conversations, loading, normalizedViewerId, rows])
  const uniqueItems = useMemo(() => {
    const seen = new Set<string>()
    return items.filter((item) => {
      const id = String(item.id || "").trim()
      if (!id || seen.has(id)) return false
      seen.add(id)
      return true
    })
  }, [items])
  const visibleItems = showAll ? uniqueItems : uniqueItems.slice(0, INITIAL_VISIBLE_COMMUNITIES)
  const hasMore = uniqueItems.length > INITIAL_VISIBLE_COMMUNITIES

  const openCommunity = (communityId: string) => {
    const id = String(communityId || "").trim()
    if (!id) return
    if (onOpenCommunity) {
      onOpenCommunity(id)
      return
    }
    window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "communities" }))
    window.dispatchEvent(new CustomEvent("ghc:open-community", { detail: { groupId: id } }))
  }

  return (
    <section
      className="mt-4 w-full px-4"
      aria-labelledby="profile-my-communities-heading"
      aria-busy={loading}
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="profile-my-communities-heading"
          className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
        >
          My Communities
        </h2>
        {!loading && normalizedViewerId && uniqueItems.length > 0 ? (
          <span className="text-[11px] font-semibold tabular-nums text-muted-foreground" aria-label={`${uniqueItems.length} confirmed Community memberships`}>
            {uniqueItems.length}
          </span>
        ) : null}
      </div>

      {loading || conversations === undefined ? (
        <div className="mt-2 rounded-2xl border border-border bg-card px-3 py-5 text-center text-[12px] text-muted-foreground" role="status" aria-live="polite">
          Loading your confirmed Community memberships…
        </div>
      ) : !normalizedViewerId ? (
        <div className="mt-2 rounded-2xl border border-border bg-card px-3 py-5 text-center text-[12px] text-muted-foreground" role="status">
          Sign in to view your Community memberships.
        </div>
      ) : uniqueItems.length === 0 ? (
        <div className="mt-2 rounded-2xl border border-dashed border-border bg-card px-3 py-6 text-center">
          <p className="text-[12px] text-muted-foreground">No confirmed Community memberships to show yet.</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Joining a Community and joining its Chat are separate choices.</p>
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "communities" }))} className="mt-3 min-h-10 rounded-full border border-border px-3.5 text-[11px] font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            Explore Communities
          </button>
        </div>
      ) : (
        <>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Confirmed Community memberships">
            {visibleItems.map((community) => {
              const communityName = String(community.name || "Community").trim() || "Community"
              const description = String(community.description || "").trim()
              const membershipLabel = membershipStateLabel(community.membershipState ?? "member")
              return (
                <li key={community.id}>
                  <button
                    type="button"
                    onClick={() => openCommunity(community.id)}
                    className="flex w-full min-h-[3.25rem] items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    aria-label={`Open ${communityName}, ${membershipLabel} membership`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-muted" aria-hidden="true">
                      {community.coverImage ? (
                        <LazyImage src={community.coverImage} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] font-bold text-muted-foreground">
                          {communityName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-foreground">{communityName}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        <span className="capitalize">{membershipLabel}</span>
                        {description ? ` · ${description.slice(0, 64)}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-muted-foreground" aria-hidden="true">Open</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {hasMore ? (
            <button
              type="button"
              onClick={() => setExpandedForViewer(showAll ? null : normalizedViewerId)}
              className="mt-2 min-h-10 w-full rounded-full border border-border px-3 text-[11px] font-bold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-expanded={showAll}
            >
              {showAll ? "Show fewer Communities" : `View all ${uniqueItems.length} Communities`}
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
