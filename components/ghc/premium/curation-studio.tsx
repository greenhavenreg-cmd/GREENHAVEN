"use client"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, BookmarkPlus, FolderPlus, Loader2, LockKeyhole, Plus, Sparkles, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
type Item = { id: string; post_id: string; note?: string | null }
type Collection = { id: string; title: string; description?: string | null; items: Item[] }
export function CurationStudio() {
  const router = useRouter()
  const [collections, setCollections] = useState<Collection[]>([])
  const [state, setState] = useState<"loading" | "ready" | "locked" | "unavailable">("loading")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [postIds, setPostIds] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const load = useCallback(async () => {
    setState("loading")
    try {
      const r = await fetch("/api/premium/curation/collections", { credentials: "same-origin", cache: "no-store" })
      const d = await r.json().catch(() => null)
      if (r.status === 403 || d?.error === "PREMIUM_REQUIRED") { setState("locked"); return }
      if (d?.error === "PREMIUM_ACCESS_UNAVAILABLE") { setState("unavailable"); return }
      if (!r.ok || !Array.isArray(d?.collections)) { setState("unavailable"); return }
      setCollections(d.collections); setState("ready")
    } catch { setState("unavailable") }
  }, [])
  useEffect(() => { void load() }, [load])
  const createCollection = async () => {
    if (title.trim().length < 2 || busy) return
    setBusy(true); setMessage("")
    try {
      const r = await fetch("/api/premium/curation/collections", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, description }) })
      const d = await r.json().catch(() => null)
      if (!r.ok) { setMessage(d?.error === "PREMIUM_REQUIRED" ? "Premium access is required." : "Could not create collection. Try again."); return }
      setTitle(""); setDescription(""); setCollections(current => [d.collection, ...current]); setMessage("Collection created.")
    } catch { setMessage("Could not reach Curation Studio.") } finally { setBusy(false) }
  }
  const addPost = async (collectionId: string) => {
    const postId = String(postIds[collectionId] || "").trim()
    if (!postId || busy) return
    setBusy(true); setMessage("")
    try {
      const r = await fetch(`/api/premium/curation/collections/${collectionId}/items`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId }) })
      const d = await r.json().catch(() => null)
      if (!r.ok) { setMessage(d?.error === "POST_ALREADY_SAVED" ? "That post is already in this collection." : "Could not save this post. Check the post ID and try again."); return }
      setCollections(current => current.map(c => c.id === collectionId ? { ...c, items: [d.item, ...c.items] } : c)); setPostIds(current => ({ ...current, [collectionId]: "" })); setMessage("Post saved to collection.")
    } catch { setMessage("Could not reach Curation Studio.") } finally { setBusy(false) }
  }
  const removePost = async (collectionId: string, postId: string) => {
    if (busy) return
    setBusy(true)
    try {
      const r = await fetch(`/api/premium/curation/collections/${collectionId}/items?postId=${encodeURIComponent(postId)}`, { method: "DELETE", credentials: "same-origin" })
      if (!r.ok) { setMessage("Could not remove this post."); return }
      setCollections(current => current.map(c => c.id === collectionId ? { ...c, items: c.items.filter(i => i.post_id !== postId) } : c))
    } catch { setMessage("Could not reach Curation Studio.") } finally { setBusy(false) }
  }
  return <main data-gh-experience="atlas-v4" data-gh-module="curation" className="mx-auto min-h-[100dvh] w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6">
    <button type="button" onClick={() => router.back()} className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold"><ArrowLeft size={16}/> Back</button>
    <div className="rounded-3xl border border-border/60 bg-gradient-to-br from-violet-500/10 via-card to-card p-5 sm:p-7">
      <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300"><Sparkles size={18}/><span className="text-xs font-extrabold uppercase tracking-[.16em]">GreenHaven Premium</span></div>
      <h1 className="mt-2 text-2xl font-black">Curation Studio</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Build reusable collections of community posts for research, discovery and editorial organisation. Your saved collections are private to your account. Saving a post does not change its curation score, reach or reward.</p>
    </div>
    {state === "loading" ? <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="animate-spin" size={16}/> Checking your Premium access…</div> : null}
    {state === "locked" ? <div className="mt-6 rounded-2xl border border-border p-5"><LockKeyhole size={20}/><h2 className="mt-2 font-bold">Premium access required</h2><p className="mt-1 text-sm text-muted-foreground">Curation Studio is an optional add-on. Your current Free, VIP or VVIP membership and its benefits remain unchanged. Premium checkout is not enabled in this release, and this screen will not take a payment.</p><button type="button" onClick={() => router.push("/")} className="mt-3 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Return to GreenHaven</button></div> : null}
    {state === "unavailable" ? <div role="alert" className="mt-6 rounded-xl border border-amber-500/30 p-4 text-sm">Curation Studio could not verify access or load saved collections. Nothing has been changed. <button type="button" onClick={() => void load()} className="ml-2 font-bold underline">Retry</button></div> : null}
    {state === "ready" ? <>
      <section className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5"><h2 className="flex items-center gap-2 font-bold"><FolderPlus size={17}/> Create a collection</h2><div className="mt-3 grid gap-2"><input value={title} onChange={e => setTitle(e.target.value)} maxLength={80} placeholder="Collection name" aria-label="Collection name" className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm"/><textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={240} placeholder="Optional description" aria-label="Collection description" rows={2} className="rounded-xl border border-border bg-background px-3 py-2 text-sm"/><button type="button" disabled={busy || title.trim().length < 2} onClick={() => void createCollection()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50"><Plus size={15}/> Create collection</button></div></section>
      <section className="mt-6"><div className="flex items-center justify-between"><h2 className="font-extrabold">Your collections</h2><span className="text-xs text-muted-foreground">{collections.length} saved</span></div>
        {!collections.length ? <p className="mt-3 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No collections yet. Create your first collection above.</p> : <div className="mt-3 grid gap-3">{collections.map(c => <article key={c.id} className="rounded-2xl border border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{c.title}</h3>{c.description ? <p className="mt-1 text-xs text-muted-foreground">{c.description}</p> : null}</div><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">{c.items.length} posts</span></div><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={postIds[c.id] || ""} onChange={e => setPostIds(v => ({ ...v, [c.id]: e.target.value }))} placeholder="Paste a post ID" aria-label="Post ID to save" className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm"/><button type="button" disabled={busy || !(postIds[c.id] || "").trim()} onClick={() => void addPost(c.id)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs font-bold disabled:opacity-50"><BookmarkPlus size={14}/> Save post</button></div>{c.items.length ? <ul className="mt-3 divide-y divide-border/70">{c.items.map(item => <li key={item.id} className="flex items-center justify-between gap-2 py-2 text-xs"><span className="truncate">Post <strong>{item.post_id}</strong>{item.note ? ` · ${item.note}` : ""}</span><button type="button" onClick={() => void removePost(c.id, item.post_id)} disabled={busy} aria-label={`Remove post ${item.post_id}`} className="rounded-md p-2 text-muted-foreground hover:bg-muted"><Trash2 size={14}/></button></li>)}</ul> : <p className="mt-3 text-xs text-muted-foreground">No posts saved in this collection yet.</p>}</article>)}</div>}</section>
    </> : null}
    {message ? <p role="status" aria-live="polite" className="mt-4 text-sm text-muted-foreground">{message}</p> : null}
  </main>
}
