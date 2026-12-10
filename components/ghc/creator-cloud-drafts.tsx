"use client"

import { useCallback, useEffect, useState } from "react"
import { Cloud, CloudDownload, CloudUpload, RefreshCw, Trash2 } from "lucide-react"
import type { PostDraft } from "@/lib/ghc-types"
import { upsertPostDraft } from "@/lib/creator/post-drafts"

type CloudDraft = PostDraft & { updatedAt?: string }

export function CreatorCloudDrafts({ localDrafts }: { localDrafts: PostDraft[] }) {
  const [remote, setRemote] = useState<CloudDraft[]>([])
  const [available, setAvailable] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  const load = useCallback(async () => {
    setBusy(true)
    try {
      const response = await fetch("/api/social/creator/drafts", { credentials: "include", cache: "no-store" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true || data?.durable !== true || !Array.isArray(data.drafts)) { setAvailable(false); setRemote([]); return }
      setAvailable(true); setRemote(data.drafts as CloudDraft[])
    } catch { setAvailable(false); setRemote([]) }
    finally { setBusy(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  const upload = async () => {
    setBusy(true); setMessage("")
    try {
      for (const draft of localDrafts) {
        const response = await fetch("/api/social/creator/drafts", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) })
        const data = await response.json().catch(() => ({}))
        if (!response.ok || data?.ok !== true) throw new Error(String(data?.error || "SAVE_FAILED"))
      }
      setMessage(`${localDrafts.length} device draft${localDrafts.length === 1 ? "" : "s"} synced to this account.`)
      await load()
    } catch (error) { setMessage(error instanceof Error && error.message === "CLOUD_DRAFTS_UNAVAILABLE" ? "Cloud draft storage is not ready. Apply the reviewed database proposal first." : "Some drafts may have synced before the interruption. Your device copies are unchanged.") }
    finally { setBusy(false) }
  }

  const restore = (draft: CloudDraft) => {
    upsertPostDraft({ id: draft.id, content: draft.content, images: draft.images, video: draft.video, pdf: draft.pdf, pdfName: draft.pdfName, visibility: draft.visibility, communityId: draft.communityId, communityName: draft.communityName, hashtags: draft.hashtags, mentions: draft.mentions })
    setMessage("Draft copied to this device. Open it from Your drafts to continue editing.")
  }

  const remove = async (id: string) => {
    setBusy(true); setMessage("")
    try {
      const response = await fetch(`/api/social/creator/drafts?id=${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) throw new Error("DELETE_FAILED")
      setRemote(items => items.filter(item => item.id !== id)); setMessage("Cloud copy deleted. Device copy, if any, was not changed.")
    } catch { setMessage("Could not delete the cloud copy.") }
    finally { setBusy(false) }
  }

  return <section className="mt-4 rounded-xl border border-border/70 bg-muted/20 p-3" aria-label="Cloud-synchronised drafts">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Cloud size={15}/><div><p className="text-xs font-bold">Cloud drafts</p><p className="text-[10px] text-muted-foreground">Private to your account · never published automatically</p></div></div><button type="button" onClick={() => void load()} disabled={busy} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-[10px] font-semibold"><RefreshCw size={12}/>Refresh</button></div>
    <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={() => void upload()} disabled={busy || localDrafts.length === 0} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-primary px-3 text-[10px] font-bold text-primary-foreground disabled:opacity-50"><CloudUpload size={12}/>Sync device drafts ({localDrafts.length})</button><span className="text-[10px] text-muted-foreground">{available === null ? "Checking cloud storage…" : available ? `${remote.length} cloud drafts` : "Cloud storage unavailable or not yet migrated"}</span></div>
    {remote.length > 0 && <ul className="mt-3 space-y-2">{remote.map(draft => <li key={draft.id} className="flex items-center gap-2 rounded-lg border border-border/60 bg-card p-2"><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{draft.content.trim() || (draft.images?.length || draft.video ? "Media draft" : "Untitled draft")}</p><p className="text-[10px] text-muted-foreground">Updated {draft.updatedAt ? new Date(draft.updatedAt).toLocaleString() : "date unavailable"}</p></div><button type="button" onClick={() => restore(draft)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-2.5 text-[10px] font-semibold"><CloudDownload size={12}/>Restore</button><button type="button" onClick={() => void remove(draft.id)} disabled={busy} aria-label="Delete cloud draft" className="min-h-9 rounded-full border border-border px-2.5 text-muted-foreground"><Trash2 size={12}/></button></li>)}</ul>}
    {message ? <p role="status" className="mt-2 text-[10px] text-muted-foreground">{message}</p> : null}
  </section>
}
