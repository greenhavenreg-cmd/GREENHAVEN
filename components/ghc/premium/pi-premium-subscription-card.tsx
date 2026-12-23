"use client"

import { useState } from "react"
import { Crown, Loader2, ShieldCheck } from "lucide-react"
import { ensurePiInitialized, ensurePiPaymentsScope, piAuthenticateOfficial } from "@/lib/pi-runtime"

const SERVICE_ID = "631"
const SERVICE_SLUG = "greenhaven-7s39"
const MERCHANT = "GAIAOM7A4LEYPB6D6X6ZVA5GDYAZKGOWA3COIJY7A52ACBS4IEVBKSUF"
const PRICE_STROOPS = "100000000"
const PERIOD_SECS = 2629746
const TRIAL_SECS = 86400
const APPROVAL_SECS = 180 * 86400

type PiSubscriptionApi = {
  getService: (subscriber: string, serviceId: string) => Promise<any>
  subscribe: (subscriber: string, serviceId: string, autoRenew: boolean, periods: string, options?: { mode: "simulate" | "submit" }) => Promise<any>
}

type PiWindow = Window & { Pi?: { SmartContract?: { Subscription?: PiSubscriptionApi; pollTransaction?: (hash: string) => Promise<{ status: string }> } } }

async function authenticateSubscriptionWallet(expectedAddress: string): Promise<string> {
  const identity = await piAuthenticateOfficial(["username", "payments", "wallet_address"])
  if (!identity.accessToken || !identity.walletAddress || identity.walletAddress.toUpperCase() !== expectedAddress.toUpperCase()) {
    throw new Error("Pi identity and subscription wallet do not match. Reopen Pi Browser and authenticate the correct wallet.")
  }
  return identity.accessToken
}

async function submitSubscriptionVerification(txHash: string, walletAddress: string) {
  const accessToken = await authenticateSubscriptionWallet(walletAddress)
  return fetch("/api/premium/subscriptions/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    credentials: "same-origin",
    body: JSON.stringify({ txHash, walletAddress }),
  })
}

export function PiPremiumSubscriptionCard() {
  const [wallet, setWallet] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [pendingHash, setPendingHash] = useState("")

  async function subscribe() {
    const address = wallet.trim()
    if (!/^G[A-Z2-7]{55}$/.test(address)) {
      setMessage("Enter your Pi Testnet wallet address (starts with G). We verify ownership from the signed subscription transaction.")
      return
    }
    setBusy(true)
    setMessage("Preparing secure Pi subscription…")
    try {
      await ensurePiInitialized()
      const permission = await ensurePiPaymentsScope()
      if (!permission.ok) throw new Error(permission.error)
      const accessToken = await authenticateSubscriptionWallet(address)
      const smartContract = (window as PiWindow).Pi?.SmartContract
      const api = smartContract?.Subscription
      if (!api || typeof smartContract?.pollTransaction !== "function") {
        throw new Error("The Pi Subscription SDK is not ready. Reopen GreenHaven in Pi Browser, then try again.")
      }
      setMessage("Checking the registered Testnet plan…")
      const service = await api.getService(address, SERVICE_ID)
      if (!service?.is_active || String(service.service_id) !== SERVICE_ID || String(service.merchant) !== MERCHANT || String(service.price) !== PRICE_STROOPS || Number(service.period_secs) !== PERIOD_SECS || Number(service.trial_period_secs) !== TRIAL_SECS) {
        throw new Error("The on-chain Service 631 details do not match the GreenHaven Premium configuration. No subscription was submitted.")
      }
      const periods = String(Math.max(1, Math.floor((APPROVAL_SECS - 1 - TRIAL_SECS) / PERIOD_SECS)))
      await api.subscribe(address, SERVICE_ID, true, periods, { mode: "simulate" })
      setMessage("Simulation passed. Approve the subscription in Pi Wallet…")
      const submitted = await api.subscribe(address, SERVICE_ID, true, periods)
      const hash = String(submitted?.hash || submitted?.txid || "")
      if (!/^[a-fA-F0-9]{64}$/.test(hash)) throw new Error("Pi did not return a valid transaction hash. Check your Pi Wallet before retrying.")
      setPendingHash(hash)
      const result = await smartContract.pollTransaction(hash)
      const status = String(result?.status || "NOT_FOUND").toUpperCase()
      if (status === "FAILED") throw new Error("Pi reports that the subscription transaction failed. No Premium access was granted.")
      if (status !== "SUCCESS") {
        setMessage("Your transaction was submitted but is still awaiting confirmation. Do not subscribe again; use Check transaction status shortly.")
        return
      }
      setMessage("Transaction confirmed. GreenHaven is verifying the subscription before enabling Premium…")
      const response = await fetch("/api/premium/subscriptions/verify", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }, credentials: "same-origin", body: JSON.stringify({ txHash: hash, walletAddress: address }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) throw new Error(data?.message || "Payment is confirmed, but server verification is pending. Premium remains locked until verification completes.")
      setMessage("GreenHaven Premium trial activated. Your one-day trial and renewal status are now recorded.")
      setPendingHash("")
      window.dispatchEvent(new CustomEvent("ghc:premium-subscription-updated"))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Subscription could not be completed.")
    } finally {
      setBusy(false)
    }
  }

  async function checkPending() {
    if (!pendingHash || !wallet.trim()) return
    setBusy(true)
    try {
      await ensurePiInitialized()
      const pollTransaction = (window as PiWindow).Pi?.SmartContract?.pollTransaction
      if (typeof pollTransaction !== "function") throw new Error("Pi transaction status is unavailable. Reopen GreenHaven in Pi Browser and retry.")
      const result = await pollTransaction(pendingHash)
      const status = String(result?.status || "NOT_FOUND").toUpperCase()
      if (status === "FAILED") {
        setPendingHash("")
        return setMessage("Pi confirms that this subscription transaction failed. No Premium access was granted; you may try again.")
      }
      if (status !== "SUCCESS") return setMessage("The transaction is not confirmed yet. Do not subscribe again; check its status again shortly.")
      const response = await submitSubscriptionVerification(pendingHash, wallet.trim())
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) throw new Error(data?.message || "Server verification is still pending.")
      setPendingHash("")
      setMessage("GreenHaven Premium trial activated.")
      window.dispatchEvent(new CustomEvent("ghc:premium-subscription-updated"))
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not verify transaction.") }
    finally { setBusy(false) }
  }

  return <section className="mb-4 rounded-2xl border border-violet-500/25 bg-card p-4 shadow-sm" aria-labelledby="gh-premium-service-title">
    <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600"><Crown size={19}/></span><div><h2 id="gh-premium-service-title" className="font-bold">GreenHaven Premium</h2><p className="text-xs text-muted-foreground">Optional Pi Testnet subscription · Service 631 · {SERVICE_SLUG}</p></div></div>
    <div className="mt-3 flex items-end justify-between"><p className="text-2xl font-black">10 Test-Pi <span className="text-xs font-medium text-muted-foreground">/ month</span></p><span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">up to 1-day trial*</span></div>
    <label className="mt-3 block text-xs font-semibold" htmlFor="gh-premium-wallet">Pi Testnet wallet address</label>
    <input id="gh-premium-wallet" autoComplete="off" spellCheck={false} value={wallet} onChange={(event) => setWallet(event.target.value.toUpperCase())} placeholder="G…" className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-violet-500" />
    <p className="mt-1 text-[10px] text-muted-foreground">*Trial eligibility is enforced by the Pi Subscription contract.</p>
    <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground"><ShieldCheck size={14} className="mt-0.5 shrink-0"/> A one-day trial is available only on the first subscription to this service. Your wallet ownership is proven by the signed transaction; Premium is enabled only after server-side Testnet verification.</p>
    <button type="button" onClick={() => void subscribe()} disabled={busy || Boolean(pendingHash)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-bold text-white disabled:opacity-60">{busy ? <><Loader2 size={16} className="animate-spin"/> Processing…</> : "Start Premium subscription"}</button>
    {pendingHash ? <button type="button" onClick={() => void checkPending()} disabled={busy} className="mt-2 min-h-10 w-full rounded-xl border border-border text-xs font-bold">Check transaction status</button> : null}
    {message ? <p role="status" aria-live="polite" className="mt-3 break-words text-xs leading-relaxed text-muted-foreground">{message}</p> : null}
  </section>
}
