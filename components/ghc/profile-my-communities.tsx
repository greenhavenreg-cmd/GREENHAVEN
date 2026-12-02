"use client"

/**
 * Profile owner — My Communities grid from authoritative membership rows only.
 * No localStorage authority. No fabricated memberships.
 */

import { listMyCommunitiesForHome } from "@/lib/domains/adapters/my-communities-home"
import type { CommunitySummary } from "@/lib/domains/contracts/communities"
import { membershipStateLabel } from "@/lib/domains/contracts/communities"
import { LazyImage } from "./lazy-image"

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
  const items: CommunitySummary[] = Array.isArray(conversations) && viewerId.trim()
    ? listMyCommunitiesForHome(conversations as any[], viewerId.trim())
    : []
  const uniqueItems = Array.from(new Map(items.filter((item) => String(item.id || "").trim()).map((item) => [String(item.id).trim(), item])).values())

  return (
    <section className="mt-4 w-full px-4" aria-labelledby="profile-my-communities-heading">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="profile-my-communities-heading"
          className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
        >
          My Communities
        </h2>
        {uniqueItems.length > 0 ? (
          <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
            {uniqueItems.length}
          </span>
        ) : null}
      </div>

      {loading || conversations === undefined ? (
        <div className="mt-2 rounded-2xl border border-border bg-card px-3 py-5 text-center text-[12px] text-muted-foreground" role="status" aria-live="polite">
          Loading your confirmed Community memberships…
        </div>
      ) : uniqueItems.length === 0 ? (
        <div className="mt-2 rounded-2xl border border-dashed border-border bg-card px-3 py-6 text-center">
          <p className="text-[12px] text-muted-foreground">No confirmed Community memberships to show yet.</p>
          <button type="button" onClick={() => { try { window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "communities" })) } catch { /* navigation remains available through the app shell */ } }} className="mt-2 min-h-10 rounded-full border border-border px-3.5 text-[11px] font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">Explore Communities</button>
        </div>
      ) : (
        <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {uniqueItems.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  if (onOpenCommunity) {
                    onOpenCommunity(c.id)
                    return
                  }
                  try {
                    window.dispatchEvent(
                      new CustomEvent("ghc:open-community", {
                        detail: { groupId: c.id },
                      })
                    )
                    window.dispatchEvent(
                      new CustomEvent("ghc:navigate-tab", { detail: "communities" })
                    )
                  } catch {
                    /* */
                  }
                }}
                className="flex w-full min-h-[3.25rem] items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                aria-label={`Open Community ${c.name}`}
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {c.coverImage ? (
                    <LazyImage
                      src={c.coverImage}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[11px] font-bold text-muted-foreground">
                      {(c.name || "C").slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-foreground">{c.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    <span className="capitalize">
                      {membershipStateLabel(c.membershipState ?? "member")}
                    </span>
                    {c.description ? ` · ${c.description.slice(0, 48)}` : ""}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
