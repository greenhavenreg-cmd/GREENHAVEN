"use client"

import { useCallback, useEffect, useState } from "react"
import { BellPlus, BellRing, Loader2 } from "lucide-react"

/** Durable storefront relationship; never implies seller verification or transaction authority. */
export function SellerFollowButton({ sellerId, disabled = false }: { sellerId: string; disabled?: boolean }) {
  const [following, setFollowing] = useState(false)
  const [followers, setFollowers] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [available, setAvailable] = useState(true)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setAvailable(true)
    void fetch(`/api/marketplace/sellers/follow?sellerId=${encodeURIComponent(sellerId)}`, {
      cache: "no-store", credentials: "same-origin", signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data?.durable) throw new Error("unavailable")
      if (!active) return
      setFollowing(Boolean(data.following))
      setFollowers(Number.isFinite(Number(data.followerCount)) ? Number(data.followerCount) : null)
    }).catch(() => { if (active) setAvailable(false) })
    return () => { active = false; controller.abort() }
  }, [sellerId])

  const toggle = useCallback(async () => {
    if (busy || disabled || !available) return
    setBusy(true)
    try {
      const response = await fetch("/api/marketplace/sellers/follow", {
        method: following ? "DELETE" : "POST",
        credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerId }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data?.durable) throw new Error(String(data?.error || "Could not update seller follow"))
      setFollowing(Boolean(data.following))
      setFollowers(Number.isFinite(Number(data.followerCount)) ? Number(data.followerCount) : null)
      window.dispatchEvent(new CustomEvent("ghc:marketplace-seller-follows-changed"))
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: data.following ? "Following this seller" : "Seller unfollowed", type: "success" } }))
    } catch (error) {
      window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message: error instanceof Error ? error.message : "Seller follow is unavailable", type: "error" } }))
    } finally { setBusy(false) }
  }, [available, busy, disabled, following, sellerId])

  if (disabled) return null
  return (
    <button type="button" onClick={() => void toggle()} disabled={busy || !available}
      aria-pressed={following} aria-label={available ? (following ? "Unfollow seller" : "Follow seller") : "Seller follow unavailable"}
      title={!available ? "Seller follow is temporarily unavailable" : undefined}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      data-testid="marketplace-seller-follow">
      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : following ? <BellRing size={14} aria-hidden /> : <BellPlus size={14} aria-hidden />}
      <span>{!available ? "Follow unavailable" : following ? "Following" : "Follow seller"}</span>
      {followers !== null ? <span className="text-muted-foreground tabular-nums">{followers.toLocaleString()}</span> : null}
    </button>
  )
}
