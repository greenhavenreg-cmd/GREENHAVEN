"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { IdentityService } from "@/lib/identity/identity-service"
import { BarChart3, RefreshCw, Sparkles, Wallet } from "lucide-react"
import { UnifiedActivityCenter } from "./unified-activity-center"
import { CreatorPublishingWorkspace } from "./creator-publishing-workspace"
import { CreatorCloudDrafts } from "./creator-cloud-drafts"
import { hasUnscopedLegacyPostDrafts, listPostDrafts, removePostDraft } from "@/lib/creator/post-drafts"
import type { PostDraft } from "@/lib/ghc-types"

type CreatorState = { exists?: boolean; tipsEnabled?: boolean; displayName?: string | null; tagline?: string | null }
type PostRow = { id: string; content?: string; visibility?: string; community_id?: string | null; community_name?: string | null; like_count?: number; comment_count?: number; share_count?: number; view_count?: number; qualified_view_count?: number; upvote_count?: number; downvote_count?: number }
type CreatorEconomy = { tipPiGross?: number; tipPiPayable?: number; tipPiPaid?: number; tipGhcSettled?: number; tipCount?: number; rewardTotal?: number; rewardAuthor?: number; rewardCuration?: number; rewardPosts?: number; walletCreatorCredits?: number; walletCreatorDebits?: number }
type EconomyState = { available?: number; pending?: number; locked?: number; balance?: number; curationBalance?: number; currency?: string; server?: { curationRedistributeEnabled?: boolean; issuanceFromSocialActions?: boolean } }
type DataQuality = { complete?: boolean; sources?: { creatorProfile?: boolean; publishedPosts?: boolean; creatorEconomy?: boolean; reputation?: boolean } }

const n = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0
const fmt = (value: unknown) => value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })

export function CreatorStudioPanel({ onClose }: { onClose?: () => void }) {
  const [loading, setLoading] = useState(true)
  const [creator, setCreator] = useState<CreatorState>({})
  const [posts, setPosts] = useState<PostRow[]>([])
  const [drafts, setDrafts] = useState<PostDraft[]>([])
  const [hasLegacyDrafts, setHasLegacyDrafts] = useState(false)
  const [rep, setRep] = useState<{ level?: number; levelName?: string; totalPoints?: number } | null>(null)
  const [economy, setEconomy] = useState<EconomyState | null>(null)
  const [creatorEconomy, setCreatorEconomy] = useState<CreatorEconomy | null>(null)
  const [dataQuality, setDataQuality] = useState<DataQuality | null>(null)
  const [windowDays, setWindowDays] = useState<"all" | 7 | 30>("all")
  const [tipsEnabled, setTipsEnabled] = useState(false)
  const [tipsAvailable, setTipsAvailable] = useState(false)
  const [tipsUnavailableReason, setTipsUnavailableReason] = useState<string | null>(null)
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)
  const [identityId, setIdentityId] = useState(() => IdentityService.getCurrentUserId())
  const loadControllerRef = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    const ownerAtStart = identityId
    if (!ownerAtStart || IdentityService.getCurrentUserId() !== ownerAtStart) return
    loadControllerRef.current?.abort()
    const controller = new AbortController()
    loadControllerRef.current = controller
    setLoading(true)
    try {
      const requestOptions = { credentials: "include" as const, cache: "no-store" as const, signal: controller.signal }
      const [creatorRes, economyRes] = await Promise.all([
        fetch("/api/social/creator", requestOptions),
        fetch("/api/social/economy/status", requestOptions),
      ])
      const [data, economyData] = await Promise.all([creatorRes.json().catch(() => ({})), economyRes.json().catch(() => ({}))])
      if (controller.signal.aborted || IdentityService.getCurrentUserId() !== ownerAtStart) return
      if (creatorRes.ok && data?.ok === true && data.durable === true) {
        const sources = data.dataQuality?.sources || {}
        setDataQuality(data.dataQuality || { complete: false })
        if (sources.creatorProfile === true) {
          setCreator(data.creator || {})
          setTipsEnabled(Boolean(data.creator?.tipsEnabled))
          setTipsAvailable(data.tipRailAvailable === true)
          setTipsUnavailableReason(typeof data.tipRailReason === "string" ? data.tipRailReason : null)
          setTipsAvailable(data.tipRailAvailable === true)
          setTipsUnavailableReason(typeof data.tipRailReason === "string" ? data.tipRailReason : null)
        } else {
          setCreator({}); setTipsEnabled(false); setTipsAvailable(false); setTipsUnavailableReason(null); setTipsAvailable(false); setTipsUnavailableReason(null)
        }
        setPosts(sources.publishedPosts === true && Array.isArray(data.posts) ? data.posts : [])
        setRep(sources.reputation === true ? data.reputation || null : null)
        setCreatorEconomy(sources.creatorEconomy === true && data.creatorEconomy?.ok === true ? data.creatorEconomy : null)
      } else {
        setDataQuality({ complete: false, sources: { creatorProfile: false, publishedPosts: false, creatorEconomy: false, reputation: false } })
        setCreator({}); setPosts([]); setRep(null); setCreatorEconomy(null); setTipsEnabled(false); setTipsAvailable(false); setTipsUnavailableReason(null); setTipsAvailable(false); setTipsUnavailableReason(null)
      }
      setEconomy(economyRes.ok && economyData?.ok === true ? economyData : null)
    } catch {
      if (!controller.signal.aborted && IdentityService.getCurrentUserId() === ownerAtStart) {
        setDataQuality({ complete: false, sources: { creatorProfile: false, publishedPosts: false, creatorEconomy: false, reputation: false } })
        setCreator({}); setPosts([]); setRep(null); setCreatorEconomy(null); setEconomy(null); setTipsEnabled(false); setTipsAvailable(false); setTipsUnavailableReason(null); setTipsAvailable(false); setTipsUnavailableReason(null)
      }
    } finally {
      if (loadControllerRef.current === controller) loadControllerRef.current = null
      if (!controller.signal.aborted && IdentityService.getCurrentUserId() === ownerAtStart) setLoading(false)
    }
  }, [identityId])

  const refreshDrafts = useCallback(() => { setDrafts(listPostDrafts()); setHasLegacyDrafts(hasUnscopedLegacyPostDrafts()) }, [])
  useEffect(() => IdentityService.subscribe((identity) => setIdentityId(identity.userId || "")), [])
  useEffect(() => {
    loadControllerRef.current?.abort()
    loadControllerRef.current = null
    setCreator({}); setPosts([]); setDrafts([]); setRep(null); setEconomy(null); setCreatorEconomy(null)
    setDataQuality(null); setTipsEnabled(false); setTipsAvailable(false); setTipsUnavailableReason(null); setMsg(""); setBusy(false)
    refreshDrafts()
    if (identityId) void load()
    else setLoading(false)
    return () => { loadControllerRef.current?.abort(); loadControllerRef.current = null }
  }, [identityId, load, refreshDrafts])
  useEffect(() => {
    const refresh = () => { refreshDrafts(); void load() }
    window.addEventListener("ghc:curation-updated", refresh)
    window.addEventListener("ghc:post-engagement", refresh)
    window.addEventListener("ghc:wallet-refresh", refresh)
    return () => {
      window.removeEventListener("ghc:curation-updated", refresh)
      window.removeEventListener("ghc:post-engagement", refresh)
      window.removeEventListener("ghc:wallet-refresh", refresh)
    }
  }, [load, refreshDrafts])
  useEffect(() => {
    window.addEventListener("ghc:post-drafts-changed", refreshDrafts)
    return () => window.removeEventListener("ghc:post-drafts-changed", refreshDrafts)
  }, [refreshDrafts])

  const filteredPosts = useMemo(() => {
    if (windowDays === "all") return posts
    const cutoff = Date.now() - windowDays * 86400000
    return posts.filter((p) => { const t = Date.parse(String((p as PostRow & { created_at?: string }).created_at || "")); return Number.isFinite(t) && t >= cutoff })
  }, [posts, windowDays])

  const totals = useMemo(() => filteredPosts.reduce((a, p) => ({
    views: a.views + n(p.view_count), qualified: a.qualified + n(p.qualified_view_count),
    likes: a.likes + n(p.like_count), comments: a.comments + n(p.comment_count), shares: a.shares + n(p.share_count),
    up: a.up + n(p.upvote_count), down: a.down + n(p.downvote_count), communities: a.communities + (p.community_id ? 1 : 0),
  }), { views: 0, qualified: 0, likes: 0, comments: 0, shares: 0, up: 0, down: 0, communities: 0 }), [filteredPosts])

  const enableStudio = async () => {
    const ownerAtStart = identityId
    if (!ownerAtStart || IdentityService.getCurrentUserId() !== ownerAtStart || dataQuality?.sources?.creatorProfile !== true) return
    setBusy(true); setMsg("")
    try {
      const res = await fetch("/api/social/creator", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipsEnabled }) })
      const data = await res.json()
      if (IdentityService.getCurrentUserId() !== ownerAtStart) return
      if (data?.ok) { setMsg("Creator Studio updated."); await load() } else setMsg(String(data?.error || "Update failed"))
    } catch { if (IdentityService.getCurrentUserId() === ownerAtStart) setMsg("Network error") }
    finally { if (IdentityService.getCurrentUserId() === ownerAtStart) setBusy(false) }
  }

  const engagementTotal = totals.likes + totals.comments + totals.shares
  const engagementRate = totals.views > 0 ? (engagementTotal / totals.views) * 100 : 0
  const nextBestAction = dataQuality?.sources?.publishedPosts !== true
    ? "Creator performance is unavailable until your published-post records can be verified."
    : filteredPosts.length === 0
      ? "Publish your first useful post to start building measurable creator performance."
    : totals.qualified === 0
      ? "Improve the opening, clarity and usefulness of your next post to earn qualified attention."
      : totals.comments === 0
        ? "Invite a specific response or question in your next post to turn attention into conversation."
        : totals.shares === 0
          ? "Create something practical people will want to save or share with their network."
          : "Review your strongest post below and build the next post around what already resonates."

  const openPost = (postId: string) => {
    window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "home" }))
    window.dispatchEvent(new CustomEvent("ghc:open-post", { detail: { postId, action: "insights" } }))
    onClose?.()
  }

  return <div className="space-y-4 p-4">
    <div className="flex items-center justify-between gap-2">
      <div><h2 className="text-lg font-bold text-foreground">Creator Studio</h2><p className="text-xs text-muted-foreground">Content, curation, reputation and wallet-backed creator activity</p></div>
      <div className="flex gap-1"><button type="button" onClick={() => void load()} disabled={loading} className="gh-hit-44 flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-50" aria-label="Refresh Creator Studio"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/></button>{onClose ? <button type="button" onClick={onClose} className="rounded-full px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted">Close</button> : null}</div>
    </div>

    {loading ? <p className="text-sm text-muted-foreground">Loading verified creator state…</p> : <>
      {dataQuality?.complete === false ? <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-100">Some creator records are temporarily unavailable. Incomplete sources are not counted as zero, and affected totals are hidden until the records can be verified.</div> : null}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2">
        <p className="px-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Performance window</p>
        <div className="flex rounded-full bg-muted p-1" role="group" aria-label="Creator performance window">
          {(["all", 30, 7] as const).map((d) => <button key={String(d)} type="button" onClick={() => setWindowDays(d)} className={`rounded-full px-3 py-1 text-[10px] font-bold ${windowDays === d ? "bg-background shadow" : "text-muted-foreground"}`}>{d === "all" ? "All" : `${d}d`}</button>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-3"><BarChart3 size={16}/><p className="mt-2 text-lg font-bold">{dataQuality?.sources?.publishedPosts !== true ? "—" : filteredPosts.length}</p><p className="text-[10px] text-muted-foreground">Published posts</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><Sparkles size={16}/><p className="mt-2 text-lg font-bold">{dataQuality?.sources?.publishedPosts !== true ? "—" : totals.qualified.toLocaleString()}</p><p className="text-[10px] text-muted-foreground">Qualified views</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-sm font-bold">↑ {dataQuality?.sources?.publishedPosts !== true ? "—" : `${totals.up} / ↓ ${totals.down}`}</p><p className="mt-3 text-[10px] text-muted-foreground">Curation signals</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><Wallet size={16}/><p className="mt-2 text-lg font-bold">{economy ? fmt(economy.available ?? economy.balance) : "—"}</p><p className="text-[10px] text-muted-foreground">Available GHC</p></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Engagement rate</p><p className="mt-1 text-xl font-bold">{dataQuality?.sources?.publishedPosts !== true ? "—" : `${engagementRate.toFixed(1)}%`}</p><p className="mt-1 text-[10px] text-muted-foreground">Interactions ÷ recorded views</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Meaningful actions</p><p className="mt-1 text-xl font-bold">{dataQuality?.sources?.publishedPosts !== true ? "—" : engagementTotal.toLocaleString()}</p><p className="mt-1 text-[10px] text-muted-foreground">Likes, comments and shares</p></div>
      </div>
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Next best action</p><p className="mt-1 text-sm font-semibold leading-5 text-foreground">{nextBestAction}</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Guidance is based only on the performance records shown here; it does not predict rewards or earnings.</p></div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-lg font-bold">{fmt(creatorEconomy?.rewardAuthor)}</p><p className="text-[10px] text-muted-foreground">Author reward recorded</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-lg font-bold">{fmt(creatorEconomy?.rewardCuration)}</p><p className="text-[10px] text-muted-foreground">Curation allocation</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-lg font-bold">{fmt(creatorEconomy?.tipGhcSettled)}</p><p className="text-[10px] text-muted-foreground">GHC tips settled</p></div>
        <div className="rounded-2xl border border-border bg-card p-3"><p className="text-lg font-bold">{fmt(creatorEconomy?.tipPiGross)}</p><p className="text-[10px] text-muted-foreground">Verified Pi tips</p></div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Creator status</p><p className="text-sm font-semibold">{dataQuality?.sources?.creatorProfile !== true ? "Unavailable" : creator.exists ? "Enabled" : "Not enabled yet"}</p></div>{rep ? <div className="text-right"><p className="text-xs font-bold">L{Number.isSafeInteger(rep.level) ? rep.level : "—"} · {rep.levelName || "Level unavailable"}</p><p className="text-[10px] text-muted-foreground">{Number.isSafeInteger(rep.totalPoints) ? Number(rep.totalPoints).toLocaleString() : "—"} reputation points</p></div> : null}</div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tipsEnabled} disabled={!tipsAvailable || dataQuality?.sources?.creatorProfile !== true || busy} onChange={(e) => setTipsEnabled(e.target.checked)}/>Allow creator tips</label>
        {!tipsAvailable && tipsUnavailableReason ? <p className="text-xs text-muted-foreground">{tipsUnavailableReason}</p> : null}
        <button type="button" disabled={busy || dataQuality?.sources?.creatorProfile !== true} onClick={() => void enableStudio()} className="inline-flex min-h-10 items-center justify-center rounded-full bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{creator.exists ? "Save settings" : "Enable Creator Studio"}</button>
        {msg ? <p className="text-xs text-muted-foreground">{msg}</p> : null}
      </div>

      <section className="rounded-2xl border border-border bg-card p-4" aria-label="Creator drafts">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div><h3 className="text-sm font-bold text-foreground">Your drafts</h3><p className="text-[10px] text-muted-foreground">Device drafts · not published</p></div>
          <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold tabular-nums">{drafts.length}</span>
        </div>
        {drafts.length ? <ul className="space-y-2">{drafts.map((draft) => <li key={draft.id} className="flex min-w-0 items-center gap-2 rounded-xl border border-border/60 bg-muted/30 p-2.5">
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-foreground">{draft.content.trim() || (draft.images.length || draft.video ? "Media draft" : "Empty draft")}</p><p className="mt-0.5 text-[10px] text-muted-foreground">Edited {new Date(draft.lastEditedAt || draft.createdAt).toLocaleString()}</p></div>
          <button type="button" onClick={() => { window.dispatchEvent(new CustomEvent("ghc:open-compose", { detail: { mode: "post", draftId: draft.id } })); onClose?.() }} className="min-h-9 shrink-0 rounded-full bg-primary px-3 text-[10px] font-bold text-primary-foreground">Open</button>
          <button type="button" onClick={() => { removePostDraft(draft.id); refreshDrafts() }} aria-label="Delete draft" className="min-h-9 shrink-0 rounded-full border border-border px-3 text-[10px] font-semibold text-muted-foreground">Delete</button>
        </li>)}</ul> : <p className="text-xs text-muted-foreground">No saved drafts for this account on this device yet. Drafts are not synced across devices.</p>}
        {hasLegacyDrafts ? <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 text-[10px] leading-4 text-muted-foreground">Older drafts on this device have no recorded account owner, so they are not imported or shown here. This protects drafts from being exposed to a different account.</p> : null}
        <CreatorCloudDrafts localDrafts={drafts}/>
        <p className="mt-3 text-[10px] leading-4 text-muted-foreground">Drafts are never published or scheduled automatically. Cloud sync requires the reviewed database proposal to be applied.</p>
      </section>

      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Content performance</p><p className="text-[10px] text-muted-foreground">{dataQuality?.sources?.publishedPosts === true ? `${totals.comments} comments · ${totals.shares} shares` : "Records unavailable"}</p></div>
        {dataQuality?.sources?.publishedPosts !== true ? <p className="text-sm text-muted-foreground">Content performance is temporarily unavailable. Refresh to try again.</p> : filteredPosts.length === 0 ? <p className="text-sm text-muted-foreground">No published posts yet.</p> : <ul className="max-h-80 space-y-2 overflow-y-auto">{filteredPosts.map((p) => <li key={p.id}><button type="button" onClick={() => openPost(p.id)} className="w-full rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-left text-xs hover:bg-muted/60"><div className="flex items-start justify-between gap-2"><p className="line-clamp-2 font-medium text-foreground">{p.content || "(media post)"}</p>{p.community_name ? <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{p.community_name}</span> : null}</div><p className="mt-1 tabular-nums text-muted-foreground">views {p.view_count ?? 0} · qualified {p.qualified_view_count ?? 0} · likes {p.like_count ?? 0} · comments {p.comment_count ?? 0} · shares {p.share_count ?? 0} · ↑{p.upvote_count ?? 0}/↓{p.downvote_count ?? 0}</p></button></li>)}</ul>}
      </div>

      <CreatorPublishingWorkspace />

      <UnifiedActivityCenter limit={12} />

      <div className="rounded-2xl border border-border/70 bg-muted/20 p-3 text-[11px] text-muted-foreground">
        {economy ? <>Wallet values come from the server economy snapshot. Creator reward/tip totals are read-only server records; they are not estimates. Curation is {economy.server?.curationRedistributeEnabled ? "wallet-funded" : "currently disabled"}; social actions do not mint GHC. Pi tips become creator-payable only after provider verification, while GHC tips require the feature-gated atomic ledger transfer.</> : <>Wallet/economy state is unavailable, so Creator Studio does not estimate or invent earnings.</>}
      </div>
    </>}
  </div>
}
