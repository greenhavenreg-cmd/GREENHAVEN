"use client"

/**
 * GreenHaven Challenge (Reward Quest)
 * Feed announcement + local progress track. Completions stay server-validated in Rewards.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import { X, Trophy, Target, Flame, Sparkles, ImagePlus, Video, FileText, Loader2 } from "lucide-react"
import { useGHC } from "@/contexts/ghc-context"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import { uploadDurableMedia } from "@/lib/media/upload-client"
import { DurableImage } from "./durable-image"

const TEMPLATES = [
  {
    id: "connect7",
    title: "7-Day Connector",
    blurb: "Send 7 meaningful messages to different people",
    days: 7,
    metric: "messages",
    target: 7,
  },
  {
    id: "post3",
    title: "Creator Spark",
    blurb: "Publish 3 helpful posts this week",
    days: 7,
    metric: "posts",
    target: 3,
  },
  {
    id: "community",
    title: "Circle Builder",
    blurb: "Join or create a community and post on the board twice",
    days: 5,
    metric: "board",
    target: 2,
  },
  {
    id: "custom",
    title: "Custom quest",
    blurb: "Define your own challenge for your network",
    days: 7,
    metric: "custom",
    target: 1,
  },
] as const

export function ChallengeComposer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { createPost, addToast } = useGHC() as {
    createPost?: (
      content: string,
      images: string[],
      video: string | null,
      pdf: string | null,
      pdfName: string | null,
      audience?: "public" | "followers" | "mutuals" | "private",
    ) => Promise<boolean>
    addToast?: (m: string, t?: string) => void
  }

  const [templateId, setTemplateId] = useState<(typeof TEMPLATES)[number]["id"]>("connect7")
  const [customTitle, setCustomTitle] = useState("")
  const [customBlurb, setCustomBlurb] = useState("")
  const [inviteNetwork, setInviteNetwork] = useState(true)
  const [busy, setBusy] = useState(false)
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false)
  const [challengeImages, setChallengeImages] = useState<string[]>([])
  const [challengeVideo, setChallengeVideo] = useState<string | null>(null)
  const [challengePdf, setChallengePdf] = useState<{ url: string; name: string } | null>(null)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [mediaProgress, setMediaProgress] = useState("")
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const busyRef = useRef(false)

  useEffect(() => {
    const sync = () => setIsOffline(typeof navigator !== "undefined" && navigator.onLine === false)
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  const uploadImages = async (files: FileList | null) => {
    const selected = Array.from(files || []).filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, 4 - challengeImages.length))
    if (!selected.length || mediaBusy) return
    setMediaBusy(true)
    try {
      for (const file of selected) {
        const uploaded = await uploadDurableMedia(file, {
          fileName: file.name,
          category: "images",
          onProgress: setMediaProgress,
        })
        if (!uploaded.ok) throw new Error(uploaded.userMessage || uploaded.error || "Image upload failed")
        if (uploaded.kind !== "image") throw new Error("The selected file is not an image")
        setChallengeImages((current) => [...current, uploaded.url].slice(0, 4))
      }
    } catch (error) {
      addToast?.(error instanceof Error ? error.message : "Could not upload challenge image", "error")
    } finally {
      setMediaBusy(false)
      setMediaProgress("")
      if (imageInputRef.current) imageInputRef.current.value = ""
    }
  }

  const uploadVideo = async (file: File | undefined) => {
    if (!file || mediaBusy) return
    if (!file.type.startsWith("video/")) { addToast?.("Choose a valid video file", "error"); return }
    setMediaBusy(true)
    try {
      const uploaded = await uploadDurableMedia(file, { fileName: file.name, category: "videos", onProgress: setMediaProgress })
      if (!uploaded.ok) throw new Error(uploaded.userMessage || uploaded.error || "Video upload failed")
      if (uploaded.kind !== "video") throw new Error("The selected file is not a video")
      setChallengeVideo(uploaded.url)
    } catch (error) {
      addToast?.(error instanceof Error ? error.message : "Could not upload challenge video", "error")
    } finally {
      setMediaBusy(false)
      setMediaProgress("")
      if (videoInputRef.current) videoInputRef.current.value = ""
    }
  }

  const uploadPdf = async (file: File | undefined) => {
    if (!file || mediaBusy) return
    if (file.type !== "application/pdf") { addToast?.("Choose a PDF document", "error"); return }
    setMediaBusy(true)
    try {
      const uploaded = await uploadDurableMedia(file, { fileName: file.name, category: "documents", onProgress: setMediaProgress })
      if (!uploaded.ok) throw new Error(uploaded.userMessage || uploaded.error || "Document upload failed")
      if (uploaded.kind !== "file") throw new Error("The selected file is not a supported document")
      setChallengePdf({ url: uploaded.url, name: file.name })
    } catch (error) {
      addToast?.(error instanceof Error ? error.message : "Could not upload challenge document", "error")
    } finally {
      setMediaBusy(false)
      setMediaProgress("")
      if (pdfInputRef.current) pdfInputRef.current.value = ""
    }
  }

  const tpl = useMemo(() => TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0], [templateId])

  const dialogRef = useDialogA11y<HTMLDivElement>(open, () => onOpenChange(false))
  if (!open) return null

  const publish = async () => {
    if (!createPost || busy || mediaBusy || busyRef.current) return
    if (templateId === "custom" && customTitle.trim().length < 4) {
      addToast?.("Give your custom challenge a clear title", "info")
      return
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      addToast?.("You are offline — launch the challenge when connected so others can see it", "info")
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      const title = templateId === "custom" ? customTitle.trim() || "Custom challenge" : tpl.title
      const blurb = templateId === "custom" ? customBlurb.trim() || tpl.blurb : tpl.blurb
      const created = await fetch("/api/social/challenges", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", title, description: blurb, metric: tpl.metric, target: tpl.target, durationDays: tpl.days, visibility: inviteNetwork ? "public" : "private" }) })
      const createdData = await created.json()
      if (!created.ok || !createdData.ok || !createdData.challenge?.id) throw new Error("Challenge storage is unavailable. Please try again.")
      const challengeId = createdData.challenge.id as string
      const body = [
        `🏆 CHALLENGE · ${title}`,
        blurb,
        "",
        `🎯 Goal: ${tpl.target} × ${tpl.metric}`,
        `📅 Window: ${tpl.days} days`,
        inviteNetwork ? "👥 Open invite — join from this post" : "Personal quest",
        "",
        "Progress is recorded by GreenHaven. Rewards, if any, require separate server validation.",
        `challengeId:${challengeId}`,
      ].join("\n")

      const ok = await createPost(body, challengeImages, challengeVideo, challengePdf?.url || null, challengePdf?.name || null, inviteNetwork ? "public" : "private")
      if (ok) {
        try {
          window.dispatchEvent(
            new CustomEvent("ghc:post-engagement", {
              detail: { kind: "challenge_create", challengeId },
            }),
          )
        } catch {
          /* */
        }
        addToast?.("Challenge launched — track it under Rewards → Missions", "success")
        setCustomTitle("")
        setCustomBlurb("")
        setChallengeImages([])
        setChallengeVideo(null)
        setChallengePdf(null)
        onOpenChange(false)
      } else {
        await fetch("/api/social/challenges", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel", challengeId }) }).catch(() => undefined)
        addToast?.("Could not publish challenge", "error")
      }
    } catch (error) {
      addToast?.(error instanceof Error ? error.message : "Could not create challenge", "error")
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-[90] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Create challenge">
      <header className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <button type="button" onClick={() => onOpenChange(false)} disabled={busy} className="rounded-full p-2 hover:bg-muted disabled:opacity-40" aria-label="Close">
          <X size={20} />
        </button>
        <h2 className="flex items-center gap-1.5 text-[15px] font-bold">
          <Trophy size={18} className="text-rose-600" /> Challenge
        </h2>
        <button
          type="button"
          disabled={busy || isOffline || mediaBusy}
          aria-busy={busy || mediaBusy}
          onClick={() => void publish()}
          className="rounded-full bg-rose-600 px-4 py-1.5 text-[13px] font-bold text-white disabled:opacity-40"
        >
          {busy ? "Launching…" : mediaBusy ? "Uploading…" : "Launch"}
        </button>
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="text-[12px] text-muted-foreground">
          Challenges are social quests. GHC rewards only land after server validation — this screen does not invent balances.
        </p>
        <div className="grid gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplateId(t.id)}
              aria-pressed={templateId === t.id}
              disabled={busy}
              className={`rounded-2xl border px-3 py-3 text-left transition ${
                templateId === t.id
                  ? "border-rose-400 bg-rose-50 dark:bg-rose-950/30"
                  : "border-border bg-card hover:bg-muted/50"
              }`}
            >
              <p className="text-[14px] font-bold text-foreground">{t.title}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{t.blurb}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t.days}d · {t.target} {t.metric}
              </p>
            </button>
          ))}
        </div>
        {templateId === "custom" ? (
          <div className="space-y-2">
            <input aria-label="Challenge title"
              value={customTitle}
              maxLength={80}
              disabled={busy}
              onChange={(e) => setCustomTitle(e.target.value.slice(0, 80))}
              placeholder="Challenge title"
              className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"
            />
            <textarea aria-label="What should people do?"
              value={customBlurb}
              maxLength={240}
              disabled={busy}
              onChange={(e) => setCustomBlurb(e.target.value.slice(0, 240))}
              placeholder="What should people do?"
              rows={3}
              className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
            />
          </div>
        ) : null}

        <section className="space-y-3 rounded-2xl border border-border/70 bg-card p-3" aria-label="Challenge media attachments">
          <div>
            <p className="text-[13px] font-bold">Add challenge media</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Images, one video, or a PDF are stored securely and attached to the challenge post.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => imageInputRef.current?.click()} disabled={busy || mediaBusy || challengeImages.length >= 4} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-border px-2 text-[11px] font-semibold disabled:opacity-50"><ImagePlus size={14}/> Photos</button>
            <button type="button" onClick={() => videoInputRef.current?.click()} disabled={busy || mediaBusy} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-border px-2 text-[11px] font-semibold disabled:opacity-50"><Video size={14}/> Video</button>
            <button type="button" onClick={() => pdfInputRef.current?.click()} disabled={busy || mediaBusy} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-border px-2 text-[11px] font-semibold disabled:opacity-50"><FileText size={14}/> PDF</button>
          </div>
          <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple className="hidden" onChange={(event) => void uploadImages(event.target.files)} />
          <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(event) => void uploadVideo(event.target.files?.[0])} />
          <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={(event) => void uploadPdf(event.target.files?.[0])} />
          {mediaBusy ? <p className="inline-flex items-center gap-2 text-[11px] text-muted-foreground" role="status"><Loader2 size={13} className="animate-spin"/>{mediaProgress || "Uploading securely…"}</p> : null}
          {challengeImages.length ? <div className="grid grid-cols-4 gap-2">{challengeImages.map((url, index) => <div key={url} className="relative overflow-hidden rounded-lg border border-border"><DurableImage src={url} alt={`Challenge image ${index + 1}`} className="aspect-square w-full object-cover"/><button type="button" onClick={() => setChallengeImages((current) => current.filter((item) => item !== url))} disabled={busy || mediaBusy} className="absolute right-1 top-1 rounded-full bg-black/65 p-1 text-white" aria-label={`Remove challenge image ${index + 1}`}><X size={12}/></button></div>)}</div> : null}
          {challengeVideo ? <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-[11px]"><span className="inline-flex items-center gap-2 font-semibold"><Video size={14}/> Video attached</span><button type="button" onClick={() => setChallengeVideo(null)} disabled={busy || mediaBusy} className="rounded-full p-1 hover:bg-muted" aria-label="Remove challenge video"><X size={14}/></button></div> : null}
          {challengePdf ? <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-[11px]"><span className="inline-flex min-w-0 items-center gap-2 font-semibold"><FileText size={14}/><span className="truncate">{challengePdf.name}</span></span><button type="button" onClick={() => setChallengePdf(null)} disabled={busy || mediaBusy} className="rounded-full p-1 hover:bg-muted" aria-label="Remove challenge PDF"><X size={14}/></button></div> : null}
        </section>
        <label className="flex items-center gap-2 text-[13px] font-semibold">
          <input type="checkbox" checked={inviteNetwork} disabled={busy} onChange={(e) => setInviteNetwork(e.target.checked)} />
          Invite network from the feed post
        </label>
        <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1">
            <Target size={12} /> Clear goal
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1">
            <Flame size={12} /> Time-boxed
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1">
            <Sparkles size={12} /> Rewards-validated
          </span>
        </div>
      </div>
    </div>
  )
}

export default ChallengeComposer
