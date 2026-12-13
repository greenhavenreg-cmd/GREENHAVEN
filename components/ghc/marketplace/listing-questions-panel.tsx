"use client"

import { useCallback, useEffect, useState } from "react"
import { CheckCircle2, HelpCircle, Loader2, MessageSquareText, Send } from "lucide-react"

type ListingQuestion = { id: string; question: string; answer?: string | null; status: "open" | "answered"; createdAt?: number; answeredAt?: number | null }

export function ListingQuestionsPanel({ listingId, isSeller }: { listingId: string; isSeller: boolean }) {
  const [questions, setQuestions] = useState<ListingQuestion[]>([])
  const [draft, setDraft] = useState("")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [available, setAvailable] = useState(true)
  const [error, setError] = useState("")

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/marketplace/listings/${encodeURIComponent(listingId)}/questions?limit=30`, { cache: "no-store", credentials: "same-origin", signal })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data?.durable) throw new Error(String(data?.error || "Questions are unavailable"))
      setQuestions(Array.isArray(data.questions) ? data.questions.filter((q: unknown) => q && typeof q === "object" && typeof (q as ListingQuestion).id === "string" && typeof (q as ListingQuestion).question === "string") : [])
      setAvailable(true); setError("")
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return
      setAvailable(false); setError("Questions could not be loaded. Retry to check the durable listing discussion.")
    } finally { if (!signal?.aborted) setLoading(false) }
  }, [listingId])

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])

  const ask = async () => {
    const question = draft.trim()
    if (busy || question.length < 8 || question.length > 1000) return
    setBusy(true); setError("")
    try {
      const key = `mqa:${crypto.randomUUID()}`
      const response = await fetch(`/api/marketplace/listings/${encodeURIComponent(listingId)}/questions`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify({ question }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data?.durable) throw new Error(String(data?.error || "Question could not be submitted"))
      setDraft(""); await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Question could not be submitted") }
    finally { setBusy(false) }
  }

  const answer = async (questionId: string) => {
    const value = String(answers[questionId] || "").trim()
    if (busy || value.length < 2 || value.length > 1000) return
    setBusy(true); setError("")
    try {
      const response = await fetch(`/api/marketplace/listings/${encodeURIComponent(listingId)}/questions/${encodeURIComponent(questionId)}/answer`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answer: value }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data?.durable) throw new Error(String(data?.error || "Answer could not be saved"))
      setAnswers((old) => ({ ...old, [questionId]: "" })); await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Answer could not be saved") }
    finally { setBusy(false) }
  }

  return (
    <section className="mx-4 my-4 rounded-2xl border border-border/60 bg-card p-3" data-testid="marketplace-listing-questions">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground"><HelpCircle size={16} aria-hidden /> Questions about this listing</h3>
        <span className="text-[10px] text-muted-foreground">Public listing Q&amp;A</span>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">Ask product and delivery questions here. Private order details belong in the order conversation.</p>
      {error ? <p className="mt-2 rounded-lg bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-200" role="status">{error}</p> : null}
      {!isSeller ? <div className="mt-3 space-y-2">
        <textarea aria-label="Ask the seller a question" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} rows={2} placeholder="Ask the seller a question… (at least 8 characters)" className="w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
        <div className="flex items-center justify-between gap-2"><span className="text-[10px] text-muted-foreground">{draft.trim().length}/1000</span><button type="button" disabled={busy || draft.trim().length < 8 || !available} onClick={() => void ask()} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-50">{busy ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Ask seller</button></div>
      </div> : null}
      <div className="mt-3 space-y-3">
        {loading ? <p className="text-xs text-muted-foreground">Loading listing questions…</p> : !available ? <button type="button" onClick={() => void refresh()} className="text-xs font-semibold text-primary underline">Retry questions</button> : questions.length === 0 ? <p className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">No questions yet. {isSeller ? "Buyers can ask you about this listing." : "Ask the first question."}</p> : questions.map((item) => (
          <article key={item.id} className="rounded-xl border border-border/50 bg-background p-3">
            <p className="flex items-start gap-2 text-sm font-medium text-foreground"><MessageSquareText size={14} className="mt-0.5 shrink-0 text-muted-foreground" />{item.question}</p>
            {item.answer ? <div className="mt-2 rounded-lg bg-muted/60 p-2.5"><p className="mb-1 flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={12} /> Seller answer</p><p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">{item.answer}</p></div> : isSeller ? <div className="mt-2 space-y-2"><textarea aria-label="Write a public answer to this listing question" rows={2} maxLength={1000} value={answers[item.id] || ""} onChange={(event) => setAnswers((old) => ({ ...old, [item.id]: event.target.value }))} placeholder="Write a public answer…" className="w-full rounded-lg border border-border bg-background p-2 text-xs" /><button type="button" disabled={busy || String(answers[item.id] || "").trim().length < 2} onClick={() => void answer(item.id)} className="min-h-8 rounded-full border border-border px-3 text-[11px] font-semibold disabled:opacity-50">Publish answer</button></div> : <p className="mt-2 text-[10px] text-muted-foreground">Waiting for the seller to answer</p>}
          </article>
        ))}
      </div>
    </section>
  )
}
