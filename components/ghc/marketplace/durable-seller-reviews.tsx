"use client"

import { useCallback, useEffect, useState } from "react"

type SellerReview = {
  id: string
  rating: number
  text: string
  sellerResponse?: string | null
  createdAt: number
  sellerRespondedAt?: number | null
}

/** Reads verified-purchase reviews from the canonical database and permits one seller response. */
export function DurableSellerReviews({ sellerId, isSeller }: { sellerId: string; isSeller: boolean }) {
  const [reviews, setReviews] = useState<SellerReview[]>([])
  const [count, setCount] = useState(0)
  const [average, setAverage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState("")

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`/api/marketplace/reviews?sellerId=${encodeURIComponent(sellerId)}&limit=20`, { cache: "no-store", signal })
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string; reviews?: SellerReview[]; count?: number; averageRating?: number } | null
      if (!response.ok || body?.ok !== true || !Array.isArray(body.reviews)) throw new Error(body?.error || "Reviews are temporarily unavailable")
      setReviews(body.reviews)
      setCount(Number(body.count || 0))
      setAverage(Number(body.averageRating || 0))
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return
      setError(cause instanceof Error ? cause.message : "Reviews are temporarily unavailable")
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [sellerId])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  async function respond(reviewId: string) {
    const responseText = String(drafts[reviewId] || "").trim()
    if (responseText.length < 3 || responseText.length > 1000 || busyId) return
    setBusyId(reviewId)
    try {
      const response = await fetch("/api/marketplace/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ reviewId, response: responseText }) })
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null
      if (!response.ok || body?.ok !== true) throw new Error(body?.error || "Seller response could not be saved")
      setDrafts((current) => ({ ...current, [reviewId]: "" }))
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Seller response could not be saved")
    } finally {
      setBusyId("")
    }
  }

  return (
    <section className="mt-3 border-t border-border/50 pt-3" aria-label="Verified purchase reviews">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold text-foreground">Verified purchase reviews</p>
        {count > 0 ? <p className="text-[11px] font-semibold text-muted-foreground">{average.toFixed(1)}★ · {count} review{count === 1 ? "" : "s"}</p> : null}
      </div>
      {loading ? <p className="mt-2 text-[11px] text-muted-foreground">Loading verified reviews…</p> : null}
      {error ? <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-amber-700 dark:text-amber-300"><span>{error}</span><button type="button" onClick={() => void load()} className="font-bold underline">Retry</button></div> : null}
      {!loading && !error && reviews.length === 0 ? <p className="mt-2 text-[11px] text-muted-foreground">No completed, payment-verified purchase reviews yet.</p> : null}
      {reviews.map((review) => (
        <article key={review.id} className="mt-2 rounded-xl border border-border/50 bg-muted/20 px-3 py-2">
          <div className="flex items-center justify-between gap-2"><p className="text-[11px] font-bold">{review.rating}/5 ★</p><time className="text-[10px] text-muted-foreground" dateTime={new Date(review.createdAt).toISOString()}>{new Date(review.createdAt).toLocaleDateString()}</time></div>
          <p className="mt-1 whitespace-pre-wrap break-words text-[11px] text-muted-foreground">{review.text}</p>
          {review.sellerResponse ? <div className="mt-2 rounded-lg border border-emerald-600/20 bg-emerald-600/5 p-2"><p className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">Seller response</p><p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] text-muted-foreground">{review.sellerResponse}</p></div> : isSeller ? (
            <div className="mt-2 space-y-1.5"><textarea aria-label="Seller response" value={drafts[review.id] || ""} onChange={(event) => setDrafts((current) => ({ ...current, [review.id]: event.target.value.slice(0, 1000) }))} rows={2} maxLength={1000} placeholder="Write one public response…" className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-[11px]" /><button type="button" disabled={busyId === review.id || String(drafts[review.id] || "").trim().length < 3} onClick={() => void respond(review.id)} className="min-h-8 rounded-full border border-border px-3 text-[10px] font-bold disabled:opacity-50">{busyId === review.id ? "Saving…" : "Respond once"}</button></div>
          ) : null}
        </article>
      ))}
    </section>
  )
}
