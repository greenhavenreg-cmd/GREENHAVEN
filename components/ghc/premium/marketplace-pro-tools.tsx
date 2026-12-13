"use client"
import { useEffect, useState } from "react"
import { Download, LockKeyhole, Sparkles } from "lucide-react"
import type { MarketplaceListing } from "@/lib/domains/marketplace-domain"

function csvCell(value: unknown) { return `"${String(value ?? "").replace(/"/g, '""')}"` }
export function MarketplaceProTools({ listings, available }: { listings: MarketplaceListing[]; available: boolean }) {
  const [access, setAccess] = useState<"loading" | "active" | "locked" | "unavailable">("loading")
  const [curationAccess, setCurationAccess] = useState(false)
  useEffect(() => {
    let live = true
    fetch("/api/premium/access", { credentials: "same-origin", cache: "no-store" })
      .then(async r => ({ ok: r.ok, data: await r.json().catch(() => null) }))
      .then(({ ok, data }) => { if (!live) return; setAccess(!ok || data?.premium?.status === "unavailable" ? "unavailable" : data?.premium?.active && data?.premium?.entitlements?.includes("marketplace_bulk_tools") ? "active" : "locked"); setCurationAccess(Boolean(ok && data?.premium?.active && data?.premium?.entitlements?.includes("curation_studio"))) })
      .catch(() => { if (live) setAccess("unavailable") })
    return () => { live = false }
  }, [])
  const exportCsv = () => {
    if (access !== "active" || typeof window === "undefined") return
    const rows = [["Listing ID", "Title", "Category", "Status", "Price", "Currency", "Available stock", "Created", "Updated"], ...listings.map(l => [l.id, l.title, l.category || "", l.status, l.price, l.currency, l.availability, l.createdAt || "", l.updatedAt || ""])]
    const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a"); a.href = url; a.download = `greenhaven-marketplace-catalogue-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="mt-3 rounded-xl border border-violet-500/20 bg-violet-500/[0.045] p-3" data-testid="marketplace-pro-tools">
    <div className="flex items-center gap-2"><Sparkles size={15} className="text-violet-600"/><p className="text-xs font-extrabold">Marketplace Pro</p><span className="ml-auto rounded-full bg-violet-500/10 px-2 py-1 text-[10px] font-bold text-violet-700 dark:text-violet-300">Premium add-on</span></div>
    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Export your own seller catalogue for stock planning and external bookkeeping. Includes listing identifiers, status, price and available stock.</p>
    <button type="button" onClick={exportCsv} disabled={access !== "active" || !available || listings.length === 0} className="mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-55" aria-describedby="marketplace-pro-status">
      {access === "active" ? <Download size={14}/> : <LockKeyhole size={14}/>} {access === "active" ? `Export catalogue CSV (${listings.length})` : access === "loading" ? "Checking Premium access…" : access === "unavailable" ? "Premium access unavailable" : "Unlock catalogue export with Premium"}
    </button>
    <p id="marketplace-pro-status" className="mt-1 text-[10px] text-muted-foreground">{access === "locked" ? "Your existing Free, VIP or VVIP membership remains unchanged. Premium is a separate optional service; checkout is not enabled yet and no payment will be taken here." : access === "active" ? "Access verified by GreenHaven's server." : "No export is available until access is verified."}</p>
    {curationAccess ? <a href="/curation-studio" className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg border border-violet-500/30 px-3 text-xs font-bold text-violet-700 dark:text-violet-300">Open Curation Studio</a> : <p className="mt-2 text-[10px] text-muted-foreground">Curation Studio is also included in the Premium service pass.</p>}
  </div>
}
