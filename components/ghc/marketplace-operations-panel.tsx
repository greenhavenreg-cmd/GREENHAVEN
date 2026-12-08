"use client"

import { useCallback, useEffect, useState } from "react"

type JsonRecord = Record<string, unknown>

async function readJson(response: Response): Promise<JsonRecord> {
  return response.json().catch(() => ({})) as Promise<JsonRecord>
}

export function MarketplaceOperationsPanel({ onOpenOrders }: { onOpenOrders?: () => void }) {
  const [role, setRole] = useState<"buyer" | "seller">("buyer")
  const [offers, setOffers] = useState<JsonRecord[]>([])
  const [returns, setReturns] = useState<JsonRecord[]>([])
  const [reconciliation, setReconciliation] = useState<JsonRecord[]>([])
  const [checkoutGroups, setCheckoutGroups] = useState<JsonRecord[]>([])
  const [selectedGroupOrderIds, setSelectedGroupOrderIds] = useState<string[]>([])
  const [groupBusy, setGroupBusy] = useState(false)
  const [storefront, setStorefront] = useState<JsonRecord>({})
  const [storeReady, setStoreReady] = useState(false)
  const [storeBusy, setStoreBusy] = useState(false)
  const [busyId, setBusyId] = useState("")
  const [feedback, setFeedback] = useState("")
  const [counterPrices, setCounterPrices] = useState<Record<string, string>>({})
  const [returnOrderId, setReturnOrderId] = useState("")
  const [returnReason, setReturnReason] = useState("not_as_described")
  const [returnDescription, setReturnDescription] = useState("")
  const [returnBusy, setReturnBusy] = useState(false)
  const [loadState, setLoadState] = useState<"loading" | "ready" | "unavailable">("loading")

  const load = useCallback(async () => {
    setLoadState("loading")
    try {
      const [offerRes, returnRes, reconRes, groupsRes] = await Promise.all([
        fetch(`/api/marketplace/offers?role=${role}&limit=30`, { credentials: "include", cache: "no-store" }),
        fetch(`/api/marketplace/returns?role=${role}&limit=30`, { credentials: "include", cache: "no-store" }),
        fetch("/api/marketplace/reconciliation?limit=50", { credentials: "include", cache: "no-store" }),
        fetch("/api/marketplace/checkout-groups?limit=20", { credentials: "include", cache: "no-store" }),
      ])
      const [offerData, returnData, reconData, groupsData] = await Promise.all([readJson(offerRes), readJson(returnRes), readJson(reconRes), readJson(groupsRes)])
      if (!offerRes.ok || !returnRes.ok || !reconRes.ok || !groupsRes.ok || offerData.ok !== true || returnData.ok !== true || reconData.ok !== true || groupsData.ok !== true) {
        setLoadState("unavailable")
        return
      }
      setOffers(Array.isArray(offerData.offers) ? offerData.offers as JsonRecord[] : [])
      setReturns(Array.isArray(returnData.cases) ? returnData.cases as JsonRecord[] : [])
      setReconciliation(Array.isArray(reconData.orders) ? reconData.orders as JsonRecord[] : [])
      setCheckoutGroups(Array.isArray(groupsData.groups) ? groupsData.groups as JsonRecord[] : [])
      setLoadState("ready")
    } catch {
      setLoadState("unavailable")
    }
  }, [role])

  const loadStorefront = useCallback(async () => {
    try {
      const response = await fetch("/api/marketplace/storefront", { credentials: "include", cache: "no-store" })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) { setStoreReady(false); return }
      const row = data.storefront && typeof data.storefront === "object" ? data.storefront as JsonRecord : {}
      setStorefront({ displayName: row.displayName || "", bio: row.bio || "", logoUrl: row.logoUrl || "", bannerUrl: row.bannerUrl || "", policies: row.policies || {} })
      setStoreReady(true)
    } catch { setStoreReady(false) }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => { void loadStorefront() }, [loadStorefront])

  const actOnOffer = async (offerId: string, action: string) => {
    setBusyId(offerId); setFeedback("")
    try {
      const counterPrice = Number(counterPrices[offerId])
      const response = await fetch(`/api/marketplace/offers/${encodeURIComponent(offerId)}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(action === "counter" ? { counterPrice } : {}) }),
      })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) throw new Error(String(data.error || "OFFER_UPDATE_FAILED"))
      setFeedback("Offer updated.")
      await load()
    } catch { setFeedback("Could not update this offer. Refresh and try again.") }
    finally { setBusyId("") }
  }

  const checkoutOffer = async (offer: JsonRecord) => {
    const offerId = String(offer.id || "")
    setBusyId(offerId); setFeedback("")
    try {
      const idempotencyKey = `offer-order-${crypto.randomUUID()}`
      const response = await fetch("/api/marketplace/orders", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ offerId, quantity: 1, idempotencyKey }),
      })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) throw new Error(String(data.error || "OFFER_CHECKOUT_FAILED"))
      setFeedback("Offer accepted for checkout. Your inventory reservation is ready; continue to payment in Orders.")
      await load()
      onOpenOrders?.()
    } catch (error) {
      setFeedback(error instanceof Error && error.message === "INSUFFICIENT_STOCK" ? "The accepted offer has insufficient stock. Contact the seller." : "Could not create checkout for this offer. Refresh and try again.")
    } finally { setBusyId("") }
  }

  const saveStorefront = async () => {
    setStoreBusy(true); setFeedback("")
    try {
      const response = await fetch("/api/marketplace/storefront", {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...storefront, contactPreferences: {} }),
      })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) throw new Error(String(data.error || "STOREFRONT_SAVE_FAILED"))
      setFeedback("Your seller storefront has been saved.")
      await loadStorefront()
    } catch { setFeedback("Could not save your storefront. Check the image URLs and retry.") }
    finally { setStoreBusy(false) }
  }

  const createCheckoutGroup = async () => {
    const selected = reconciliation.filter((row) => selectedGroupOrderIds.includes(String(row.id)))
    const currency = String(selected[0]?.currency || "").toUpperCase()
    if (!selected.length || selected.some((row) => !row.canGroup || String(row.currency).toUpperCase() !== currency)) return
    setGroupBusy(true); setFeedback("")
    try {
      const idempotencyKey = `checkout-group-${crypto.randomUUID()}`
      const response = await fetch("/api/marketplace/checkout-groups", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey }, body: JSON.stringify({ orderIds: selectedGroupOrderIds, currency, idempotencyKey }) })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) throw new Error(String(data.error || "CHECKOUT_GROUP_FAILED"))
      setSelectedGroupOrderIds([]); setFeedback("Checkout recovery group saved. Each order keeps its own payment step; no pooled charge was created.")
      await load()
    } catch { setFeedback("Could not save this checkout recovery group. Confirm the orders use the same currency and belong to your buyer account.") }
    finally { setGroupBusy(false) }
  }

  const submitReturn = async () => {
    setReturnBusy(true); setFeedback("")
    try {
      const idempotencyKey = `return-${crypto.randomUUID()}`
      const response = await fetch("/api/marketplace/returns", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ orderId: returnOrderId.trim(), reasonCode: returnReason, description: returnDescription.trim(), idempotencyKey }),
      })
      const data = await readJson(response)
      if (!response.ok || data.ok !== true) throw new Error(String(data.error || "RETURN_CREATE_FAILED"))
      setReturnOrderId(""); setReturnDescription(""); setFeedback("Buyer-protection case submitted. The seller can now review it.")
      await load()
    } catch (error) {
      setFeedback(error instanceof Error && error.message === "RETURN_WINDOW_CLOSED" ? "The 14-day return window has closed." : "Could not submit this request. Confirm the order ID and eligibility, then retry.")
    } finally { setReturnBusy(false) }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border/70 bg-card p-3 sm:p-4" aria-label="Marketplace operations">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="text-sm font-bold">Marketplace operations</h3><p className="text-[11px] text-muted-foreground">Offers, seller profile, buyer protection and payment verification</p></div>
        <div className="flex rounded-full border border-border p-1" role="group" aria-label="Marketplace role">
          {(["buyer", "seller"] as const).map((value) => <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={`rounded-full px-3 py-1.5 text-[11px] font-bold capitalize ${role === value ? "bg-emerald-700 text-white" : "text-muted-foreground"}`}>{value}</button>)}
        </div>
      </div>
      {feedback ? <p role="status" className="rounded-lg bg-muted px-3 py-2 text-xs">{feedback}</p> : null}
      {role === "seller" ? (
        <div className="space-y-2 rounded-xl border border-border/60 p-3">
          <h4 className="text-xs font-bold">Your storefront</h4>
          {!storeReady ? <p className="text-[11px] text-muted-foreground">Storefront data is unavailable. You can still try saving a new profile.</p> : null}
          <label className="block text-[11px] font-medium">Store display name<input value={String(storefront.displayName || "")} onChange={(e) => setStorefront((v) => ({ ...v, displayName: e.target.value }))} maxLength={100} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></label>
          <label className="block text-[11px] font-medium">About your store<textarea value={String(storefront.bio || "")} onChange={(e) => setStorefront((v) => ({ ...v, bio: e.target.value.slice(0,1200) }))} maxLength={1200} rows={3} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>
          <label className="block text-[11px] font-medium">Logo URL (HTTPS)<input value={String(storefront.logoUrl || "")} onChange={(e) => setStorefront((v) => ({ ...v, logoUrl: e.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></label>
          <label className="block text-[11px] font-medium">Banner URL (HTTPS)<input value={String(storefront.bannerUrl || "")} onChange={(e) => setStorefront((v) => ({ ...v, bannerUrl: e.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></label>
          <button type="button" disabled={storeBusy} onClick={() => void saveStorefront()} className="min-h-10 rounded-full bg-emerald-700 px-4 text-xs font-bold text-white disabled:opacity-50">{storeBusy ? "Saving…" : "Save storefront"}</button>
        </div>
      ) : null}
      <div className="space-y-2">
        <h4 className="text-xs font-bold">{role === "buyer" ? "Your offers" : "Offers to your listings"}</h4>
        {loadState === "loading" ? <p className="text-xs text-muted-foreground">Loading marketplace activity…</p> : null}
        {loadState === "unavailable" ? <button type="button" onClick={() => void load()} className="text-xs font-semibold text-emerald-700">Marketplace activity unavailable · Retry</button> : null}
        {loadState === "ready" && offers.length === 0 ? <p className="text-xs text-muted-foreground">No offers yet.</p> : null}
        {offers.map((offer) => {
          const id = String(offer.id || "")
          const status = String(offer.status || "")
          const price = Number(offer.offered_price || 0)
          return <article key={id} className="space-y-2 rounded-xl border border-border/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold">{String(offer.listing_title || `Listing ${String(offer.listing_id || "").slice(0,12)}`)}{offer.variant_label ? ` · ${String(offer.variant_label)}` : ""}</span><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-bold capitalize">{status}</span></div>
            <p className="text-sm font-bold">{price.toLocaleString()} {String(offer.currency || "")}</p>
            {offer.seller_message ? <p className="text-xs text-muted-foreground">Seller: {String(offer.seller_message)}</p> : null}
            {offer.buyer_message ? <p className="text-xs text-muted-foreground">Your note: {String(offer.buyer_message)}</p> : null}
            {role === "seller" && status === "pending" ? <div className="flex flex-wrap gap-2"><button type="button" disabled={busyId === id} onClick={() => void actOnOffer(id,"accept")} className="min-h-9 rounded-full bg-emerald-700 px-3 text-[11px] font-bold text-white">Accept</button><button type="button" disabled={busyId === id} onClick={() => void actOnOffer(id,"reject")} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold">Reject</button><input aria-label="Counteroffer price" type="number" min="0.00000001" max={Number(offer.listing_price)} step="0.00000001" value={counterPrices[id] || ""} onChange={(e) => setCounterPrices((v) => ({ ...v, [id]: e.target.value }))} placeholder="Counter price" className="min-h-9 w-28 rounded-lg border border-border bg-background px-2 text-xs" /><button type="button" disabled={busyId === id || !counterPrices[id]} onClick={() => void actOnOffer(id,"counter")} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold">Counter</button></div> : null}
            {role === "buyer" && status === "countered" ? <button type="button" disabled={busyId === id} onClick={() => void actOnOffer(id,"accept_counter")} className="min-h-9 rounded-full bg-emerald-700 px-3 text-[11px] font-bold text-white">Accept counter · {Number(offer.counter_price || 0).toLocaleString()} {String(offer.currency || "")}</button> : null}
            {role === "buyer" && status === "pending" ? <button type="button" disabled={busyId === id} onClick={() => void actOnOffer(id,"withdraw")} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold">Withdraw offer</button> : null}
            {role === "buyer" && status === "accepted" ? <button type="button" disabled={busyId === id} onClick={() => void checkoutOffer(offer)} className="min-h-10 rounded-full bg-emerald-700 px-4 text-xs font-bold text-white">{busyId === id ? "Preparing checkout…" : "Continue to checkout"}</button> : null}
          </article>
        })}
      </div>
      <div className="space-y-2 border-t border-border/60 pt-3">
        <h4 className="text-xs font-bold">Buyer protection cases</h4>
        {role === "buyer" ? <div className="grid gap-2 rounded-xl border border-border/60 p-3">
          <label className="text-[11px] font-medium">Order ID<input value={returnOrderId} onChange={(e) => setReturnOrderId(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" placeholder="Paste your marketplace order ID" /></label>
          <label className="text-[11px] font-medium">Reason<select value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="not_as_described">Not as described</option><option value="damaged">Damaged</option><option value="not_received">Not received</option><option value="wrong_item">Wrong item</option><option value="service_issue">Service issue</option><option value="other">Other</option></select></label>
          <label className="text-[11px] font-medium">Explain the issue<textarea value={returnDescription} onChange={(e) => setReturnDescription(e.target.value.slice(0,2000))} rows={3} maxLength={2000} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" /></label>
          <button type="button" disabled={returnBusy || !returnOrderId.trim() || returnDescription.trim().length < 10} onClick={() => void submitReturn()} className="min-h-10 rounded-full border border-emerald-700/40 px-4 text-xs font-bold text-emerald-800 disabled:opacity-50 dark:text-emerald-200">{returnBusy ? "Submitting…" : "Submit buyer-protection case"}</button>
          <p className="text-[10px] text-muted-foreground">Eligibility is checked against your verified order and delivery record. Opening a case does not automatically issue a refund.</p>
        </div> : null}
        {returns.length === 0 ? <p className="text-xs text-muted-foreground">No protection cases found.</p> : returns.map((item) => {
          const id = String(item.id || "")
          return <article key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 p-3"><div><p className="text-xs font-semibold">Order {String(item.order_id || "").slice(0,18)} · {String(item.reason_code || "").replaceAll("_"," ")}</p><p className="text-[11px] text-muted-foreground">{String(item.status || "")}</p></div>{role === "seller" && item.status === "requested" ? <div className="flex gap-2"><button type="button" disabled={busyId===id} onClick={async()=>{setBusyId(id);try{const r=await fetch(`/api/marketplace/returns/${encodeURIComponent(id)}`,{method:"PATCH",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"approve",response:"Return request approved for the next review step."})});if(!r.ok)throw new Error();await load()}catch{setFeedback("Could not update the protection case.")}finally{setBusyId("")}}} className="min-h-9 rounded-full bg-emerald-700 px-3 text-[11px] font-bold text-white">Approve</button><button type="button" disabled={busyId===id} onClick={async()=>{setBusyId(id);try{const r=await fetch(`/api/marketplace/returns/${encodeURIComponent(id)}`,{method:"PATCH",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reject",response:"Return request declined. Please review the order details."})});if(!r.ok)throw new Error();await load()}catch{setFeedback("Could not update the protection case.")}finally{setBusyId("")}}} className="min-h-9 rounded-full border border-border px-3 text-[11px] font-bold">Reject</button></div> : null}</article>
        })}
      </div>
      <div className="space-y-2 border-t border-border/60 pt-3">
        <div className="flex items-center justify-between gap-2"><h4 className="text-xs font-bold">Payment-to-ledger reconciliation</h4><button type="button" onClick={() => void load()} className="text-[11px] font-semibold text-emerald-700">Refresh</button></div>
        <p className="text-[10px] text-muted-foreground">Read-only comparison of marketplace orders against GHC ledger transactions or PI payment intents. It does not repair or move funds.</p>
        {reconciliation.length === 0 && loadState === "ready" ? <p className="text-xs text-muted-foreground">No order records to reconcile.</p> : null}
        {reconciliation.slice(0,20).map((row) => { const id=String(row.id); const firstCurrency=String(reconciliation.find((item)=>selectedGroupOrderIds.includes(String(item.id)))?.currency||""); const selectable=Boolean(row.canGroup)&&(!firstCurrency||String(row.currency)===firstCurrency)&& (selectedGroupOrderIds.includes(id)||selectedGroupOrderIds.length<20); return <div key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2">{row.canGroup ? <label className="flex items-center gap-2 text-[11px]"><input type="checkbox" checked={selectedGroupOrderIds.includes(id)} disabled={!selectable} onChange={(e)=>setSelectedGroupOrderIds((current)=>e.target.checked?[...current,id]:current.filter((value)=>value!==id))}/>{id.slice(0,18)} · {String(row.currency || "")}</label> : <span className="text-[11px]">{id.slice(0,18)} · {String(row.currency || "")}</span>}<span className="flex items-center gap-2"><span className="text-[10px] text-muted-foreground">{row.sellerNet != null ? `Net ${String(row.sellerNet)} · Fee ${String(row.platformCommission ?? "—")}` : ""}</span><span className={`text-[10px] font-bold ${row.reconciliationStatus === "matched" ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>{String(row.reconciliationStatus || "unknown").replaceAll("_"," ")}</span></span></div> })}
        {selectedGroupOrderIds.length ? <button type="button" disabled={groupBusy} onClick={() => void createCheckoutGroup()} className="min-h-10 rounded-full border border-emerald-700/40 px-4 text-xs font-bold text-emerald-800 disabled:opacity-50 dark:text-emerald-200">{groupBusy ? "Saving recovery group…" : `Save recovery group (${selectedGroupOrderIds.length})`}</button> : null}
        {checkoutGroups.length ? <div className="space-y-1"><p className="text-[10px] font-bold text-muted-foreground">Saved checkout recovery groups</p>{checkoutGroups.slice(0,5).map((group)=><div key={String(group.id)} className="rounded-lg border border-border/60 px-3 py-2 text-[10px]">{String(group.currency)} · {Array.isArray(group.order_ids)?group.order_ids.length:0} orders · {String(group.status)} <button type="button" onClick={onOpenOrders} className="ml-2 font-bold text-emerald-700">Open orders</button></div>)}</div> : null}
      </div>
    </section>
  )
}
