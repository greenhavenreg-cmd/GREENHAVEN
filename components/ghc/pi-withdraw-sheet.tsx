"use client"

import { fetchWithTimeout } from "@/lib/client/fetch-timeout"
import { secureUUID } from "@/lib/secure-id"
import { buildWithdrawalAuthorizationChecklist, withdrawalNotReadyMessage } from "@/lib/wallet/withdrawal-authorization-checklist"

import { releaseReservedPi, emitWalletBalanceRefresh } from "@/lib/wallet/release-reserved-pi"

/**
 * Exchange-style Pi withdrawal sheet.
 * Flow: wallet authorization check → (if missing) genuine Pi consent → quote → review → PIN → submit.
 * The quote is NEVER requested until the server confirms an active authorization whose Pi UID
 * matches the linked identity. Consent uses Pi.authenticate + server-side verification
 * (lib/client/pi-wallet-consent.ts); the browser never supplies a UID or an "authorized" flag.
 * Never invents paid results; A2U execution remains Testnet-flag and worker dependent.
 */

import { PinRecoveryPanel } from "./pin-recovery-panel"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Eye, EyeOff, Loader2, ShieldCheck, X, Wallet, Check } from "lucide-react"
import { apiRequest } from "@/lib/client/api-request"
import { userFacingError } from "@/lib/ux/user-facing-errors"
import { fetchWalletAuthorizationStatus, requestPiWalletConsent } from "@/lib/client/pi-wallet-consent"
import {
  atomicToPiString,
  floorPiToAtomic,
  formatPiAmount,
  parsePiInput,
  piInputMessage,
} from "@/lib/wallet/pi-amount"
import { sanitizeAmountInput } from "@/lib/wallet/amount-input"
import { celebrate } from "@/lib/success-moment"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"

type LimitHints = { availableAtomic?: number; minPayoutAtomic?: number; maxSinglePayoutAtomic?: number }

function humanizeApiError(code?: string | null, message?: string | null, hints?: LimitHints): string {
  if (message && !/^[A-Z][A-Z0-9_]{3,}$/.test(message.trim())) return message
  const c = (code || "").toUpperCase()
  if (c === "PAYOUT_ALREADY_IN_PROGRESS") {
    return "You already have a Pi withdrawal awaiting confirmation. No new request was created and no additional Pi was reserved. Check the existing request status before trying again."
  }
  if (c === "WALLET_AUTHORIZATION_REQUIRED" || c === "PI_WALLET_ADDRESS_VERIFICATION_REQUIRED") {
    return "Reconnect your Pi wallet and approve the wallet-address permission before withdrawing. GreenHaven will check the actual provider destination before submitting any transfer."
  }
  if (c === "PAYOUT_CONSENT_REFRESH_REQUIRED") {
    return "GreenHaven has been upgraded, so please authorize Pi payouts once more. Your balance is unchanged and nothing was reserved or sent. Tap Allow on the wallet-address prompt, then continue."
  }
  if (c === "PI_WALLET_ADDRESS_REQUIRED" || c === "PI_WALLET_SCOPE_NOT_GRANTED") {
    return "Pi did not confirm wallet-address permission. Open this app in Pi Browser, tap Allow on the wallet-address prompt, and ensure wallet_address is enabled for GreenHaven in the Pi Developer Portal."
  }
  if (c === "WALLET_SCOPE_MIGRATION_REQUIRED") {
    return "Pi confirmed your wallet permission, but GreenHaven's payout database has not been updated for it yet. Nothing was reserved. This needs an operator update; retrying will not help."
  }
  if (c === "PI_WALLET_ADDRESS_INVALID" || c === "PI_WALLET_ADDRESS_MISMATCH") {
    return "Pi returned conflicting wallet details. No payout was submitted; reconnect your Pi wallet and try again."
  }
  if (c === "PI_WALLET_ADDRESS_CHANGED_SINCE_REQUEST") {
    return "Your Pi wallet address changed after this withdrawal was reserved. The existing request is held safely; reconcile or cancel it before creating a new withdrawal."
  }
  if (c === "PI_PAYOUT_WALLET_ADDRESS_MISMATCH" || c === "PI_PROVIDER_WALLET_ADDRESS_UNAVAILABLE") {
    return "Pi's payment destination could not be confirmed against your connected wallet. The payout was not submitted; operator review is required."
  }
  if (c === "WALLET_AUTHORIZATION_UNAVAILABLE") {
    return "Wallet authorization is temporarily unavailable. Withdrawals remain blocked; please try again shortly."
  }
  if (c === "INSUFFICIENT_WITHDRAWABLE" || c === "INSUFFICIENT_BALANCE" || c === "INSUFFICIENT_AVAILABLE_EARNINGS") {
    return typeof hints?.availableAtomic === "number"
      ? `Not enough withdrawable Pi. Available: ${formatPi(hints.availableAtomic / PI_SCALE)} π.`
      : "Not enough withdrawable Pi for this amount."
  }
  if (c === "BELOW_MIN_PAYOUT") {
    return typeof hints?.minPayoutAtomic === "number"
      ? `The minimum withdrawal is ${formatPi(hints.minPayoutAtomic / PI_SCALE)} π.`
      : "That amount is below the minimum withdrawal."
  }
  if (c === "ABOVE_MAX_SINGLE_PAYOUT") {
    return typeof hints?.maxSinglePayoutAtomic === "number"
      ? `The maximum single withdrawal is ${formatPi(hints.maxSinglePayoutAtomic / PI_SCALE)} π.`
      : "That amount is above the maximum single withdrawal."
  }
  if (c === "LINKED_PI_IDENTITY_REQUIRED") {
    return "Sign in with Pi so your wallet is linked before withdrawing."
  }
  if (c === "PI_EARNINGS_PAYOUT_REQUESTS_DISABLED") {
    return "Withdrawal requests are not enabled on this deployment yet."
  }
  if (c === "PI_EARNINGS_PAYOUT_EXECUTION_DISABLED") {
    return "Testnet payout execution is not fully enabled. Your balance is untouched and stays available."
  }
  if (c === "PAYOUT_SERVICE_UNAVAILABLE") {
    return "The Testnet payout service is not connected to its secure database. No Pi was reserved."
  }
  if (c === "PIN_PROOF_SECRET_MISSING") {
    return "Withdrawal PIN verification is not configured on this deployment. Set GH_PIN_PROOF_SECRET (or GHC_PIN_PROOF_SECRET) in Testnet Preview. No Pi was reserved."
  }
  if (c === "PI_EARNINGS_EXECUTOR_NOT_CONFIGURED") {
    return "The Testnet payout executor key is missing or too short. No Pi was reserved; the operator must configure PI_EARNINGS_EXECUTOR_KEY in Preview."
  }
  if (c === "PI_SERVER_CREDENTIALS_MISSING") {
    return "The Testnet Pi payout wallet credentials are not configured. No Pi was reserved; the operator must configure the Pi API key and Testnet wallet seed."
  }
  if (c === "AMOUNT_REQUIRED" || c === "AMOUNT_TOO_SMALL") {
    return "Enter a valid Pi amount to withdraw."
  }
  return userFacingError(code || message)
}

type Props = {
  open: boolean
  onClose: () => void
  availablePi?: number | null
  linkedUsername?: string | null
  onCompleted?: () => void
  /** Opens Wallet → Security & PIN, where the withdrawal PIN is created and changed. */
  onSetupPin?: () => void
}

type AuthSnap = {
  authorizationActive: boolean
  mappedUsername: string | null
  hasMapping: boolean
  /** Linked Pi app UID when the server reports one (never shown in full when sensitive). */
  piAppUid?: string | null
  piWalletAddress?: string | null
  walletAddressSource?: "platform_api" | "pi_sdk_scope" | "provider_payment" | null
  walletAddressVerifiedAt?: string | null
  uidMatches?: boolean
  /** Server reason the authorization is not active (e.g. PAYOUT_CONSENT_REFRESH_REQUIRED after a system upgrade). */
  reason?: string | null
}

const PI_SCALE = 10_000_000 // must equal PI_ATOMIC_SCALE in lib/wallet/pi-amount.ts

function floorToAtomic(pi: number): number {
  return floorPiToAtomic(pi)
}

function atomicToPi(atomic: number): number {
  return atomic / PI_SCALE
}

function formatPi(n: number): string {
  return formatPiAmount(n)
}

export function PiWithdrawSheet({ open, onClose, availablePi, linkedUsername, onCompleted, onSetupPin }: Props) {
  const [amountStr, setAmountStr] = useState("")
  const [auth, setAuth] = useState<AuthSnap | null>(null)
  const quoteSeq = useRef(0)
  // One idempotency key per withdrawal intent: network retries of the same amount reuse it, so a
  // retry can never create a second payout request. Cleared only after the server accepts it.
  const intentRef = useRef<{ amountAtomic: number; key: string } | null>(null)
  // Synchronous single-flight guards: state flags only update after a render, so two taps in the
  // same frame could both pass a `submitting` check. Refs close that window for money actions.
  const submitInFlightRef = useRef(false)
  const pinInFlightRef = useRef(false)
  const releaseInFlightRef = useRef(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authorizing, setAuthorizing] = useState(false)
  const [quoting, setQuoting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [releasingReserved, setReleasingReserved] = useState(false)
  const [releaseNote, setReleaseNote] = useState<string | null>(null)
  const [showRecovery, setShowRecovery] = useState(false)
  const [quote, setQuote] = useState<{
    amountAtomic: number
    gross: number
    fee: number
    net: number
    recipientUsername?: string | null
  } | null>(null)
  const [consentError, setConsentError] = useState<{ message: string; retryable: boolean } | null>(null)
  const [consentDone, setConsentDone] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [consentChecked, setConsentChecked] = useState(false)
  const [confirmCode, setConfirmCode] = useState("")
  const [pinConfigured, setPinConfigured] = useState<boolean | null>(null)
  const [pinStatusError, setPinStatusError] = useState<string | null>(null)
  const [pinInput, setPinInput] = useState("")
  const [pinConfirmInput, setPinConfirmInput] = useState("")
  const [pinProofValue, setPinProofValue] = useState("")
  const [withdrawalStep, setWithdrawalStep] = useState<"amount" | "pin" | "pin-confirm" | "review">("amount")
  const [showPin, setShowPin] = useState(false)
  const [pinBusy, setPinBusy] = useState(false)
  const bodyScrollRef = useRef<HTMLDivElement | null>(null)

  // Sticky max: once we have a positive withdrawable figure for this open session,
  // do not regress to 0 when the parent briefly re-hydrates with null (looks like a reserve wipe).
  const incomingMax =
    typeof availablePi === "number" && Number.isFinite(availablePi) ? Math.max(0, availablePi) : null
  const stickyMaxRef = useRef<number>(0)
  if (open && incomingMax !== null && incomingMax > 0) {
    stickyMaxRef.current = incomingMax
  }
  if (!open) {
    stickyMaxRef.current = 0
  }
  const maxPi = incomingMax !== null && incomingMax > 0
    ? incomingMax
    : stickyMaxRef.current > 0
      ? stickyMaxRef.current
      : incomingMax === 0
        ? 0
        : stickyMaxRef.current
  const latestMaxPiRef = useRef(maxPi)
  latestMaxPiRef.current = maxPi
  const loadAuthRef = useRef<(() => Promise<boolean>) | null>(null)
  /** Only reset form state on closed→open; parent remounts or balance hydration must not wipe amount/PIN. */
  const wasOpenRef = useRef(false)
  const sessionIdRef = useRef(0)
  const amountTouchedRef = useRef(false)

  const loadAuth = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true)
    try {
      // Database-backed status; a browser flag is never trusted. Bound the wait so the sheet cannot hang.
      const res = await Promise.race([
        fetchWalletAuthorizationStatus(),
        new Promise<{ ok: false; code: string }>((resolve) =>
          setTimeout(() => resolve({ ok: false, code: "AUTH_STATUS_TIMEOUT" }), 10_000),
        ),
      ])
      if (res.ok) {
        const active = res.status.authorizationActive === true && res.status.uidMatchesAuthorization === true
        setAuth({
          authorizationActive: active,
          mappedUsername: res.status.mappedUsername || linkedUsername || null,
          hasMapping: res.status.hasMapping === true,
          piAppUid: res.status.authorizedPiAppUid || null,
          piWalletAddress: res.status.piWalletAddress || null,
          walletAddressSource: res.status.walletAddressSource || null,
          walletAddressVerifiedAt: res.status.walletAddressVerifiedAt || null,
          uidMatches: res.status.uidMatchesAuthorization === true,
          reason: res.status.authorizationReason || null,
        })
        return active
      }
      setAuth({
        authorizationActive: false,
        mappedUsername: linkedUsername || null,
        hasMapping: false,
        piAppUid: null,
        piWalletAddress: null,
        walletAddressSource: null,
        walletAddressVerifiedAt: null,
        uidMatches: false,
      })
      if (!res.ok && "code" in res && res.code === "AUTH_STATUS_TIMEOUT") {
        setConsentError({
          message: "Could not verify wallet authorization in time. Check your connection and try again.",
          retryable: true,
        })
      }
      return false
    } catch {
      setAuth({
        authorizationActive: false,
        mappedUsername: linkedUsername || null,
        hasMapping: false,
        piAppUid: null,
        piWalletAddress: null,
        walletAddressSource: null,
        walletAddressVerifiedAt: null,
        uidMatches: false,
      })
      return false
    } finally {
      setAuthLoading(false)
    }
  }, [linkedUsername])
  loadAuthRef.current = loadAuth

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      // Never keep a typed PIN around once the sheet is closed.
      setPinInput("")
      setPinConfirmInput("")
      setPinProofValue("")
      setShowPin(false)
      return
    }
    // Initialise once per open transition. Balance and linked-identity hydration must
    // never reset an amount/PIN while the user is completing the withdrawal.
    // Re-entry while already open (parent re-render / remount with open still true): keep form.
    if (wasOpenRef.current) return
    wasOpenRef.current = true
    sessionIdRef.current += 1
    amountTouchedRef.current = false
    setMsg(null)
    setQuote(null)
    setConsentChecked(false)
    setConsentError(null)
    setConsentDone(false)
    setReleaseNote(null)
    setShowRecovery(false)
    setConfirmCode("")
    setPinInput("")
    setPinConfirmInput("")
    setPinProofValue("")
    setWithdrawalStep("amount")
    setPinConfigured(null)
    setPinStatusError(null)
    quoteSeq.current += 1
    intentRef.current = null
    // Start empty: pre-filling the whole balance led users to reserve everything by accident.
    // "Max" below remains one tap for anyone who wants to withdraw the full amount.
    setAmountStr("")
    bodyScrollRef.current?.scrollTo({ top: 0 })
    void loadAuthRef.current?.()
    const sessionAtOpen = sessionIdRef.current
    ;(async () => {
      try {
        const res = await fetchWithTimeout("/api/identity/withdrawal-pin", {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
          timeoutMs: 15_000,
        })
        if (sessionAtOpen !== sessionIdRef.current) return
        const body = (await res.json().catch(() => null)) as { ok?: boolean; configured?: boolean; error?: string } | null
        if (res.ok && body?.ok === true && typeof body.configured === "boolean") {
          setPinConfigured(body.configured)
          setPinStatusError(null)
        } else {
          setPinConfigured(null)
          setPinStatusError(body?.error === "PIN_TABLE_PENDING"
            ? "Withdrawal PIN storage is not ready. Please contact support; no PIN was created."
            : "Could not verify your withdrawal PIN status. Try again before continuing.")
        }
      } catch {
        if (sessionAtOpen === sessionIdRef.current) {
          setPinConfigured(null)
          setPinStatusError("Could not verify your withdrawal PIN status. Check your connection and reopen the withdrawal sheet.")
        }
      }
    })()
  }, [open])

  const parsedAmount = useMemo(() => parsePiInput(amountStr), [amountStr])
  const amountError = amountStr.trim() && !parsedAmount.ok ? piInputMessage(parsedAmount.code) : null
  const amountPi = useMemo(() => {
    if (!parsedAmount.ok) return 0
    const n = parsedAmount.atomic / PI_SCALE
    // Do not clamp typed amount to a still-hydrating maxPi (0) — that zeros the field while typing.
    if (maxPi > 0) return Math.min(n, maxPi)
    return n
  }, [parsedAmount, maxPi])

  const overBalance = parsedAmount.ok && maxPi > 0 && parsedAmount.atomic > floorToAtomic(maxPi)

  const feePreview = useMemo(() => {
    if (amountPi <= 0) return null
    const netAtomic = floorToAtomic(amountPi)
    const grossAtomic = Math.ceil((netAtomic * 10_000) / 9_700)
    const feeAtomic = grossAtomic - netAtomic
    return {
      gross: atomicToPi(grossAtomic),
      fee: atomicToPi(feeAtomic),
      net: atomicToPi(netAtomic),
    }
  }, [amountPi])

  useEffect(() => {
    // A quote and its PIN proof are valid only for the exact amount reviewed.
    if (quote && quote.amountAtomic !== floorToAtomic(amountPi)) {
      setQuote(null)
      setPinProofValue("")
      setWithdrawalStep("amount")
      intentRef.current = null
    }
  }, [amountPi, quote])

  const destination = auth?.mappedUsername || linkedUsername || null
  const needsConsent = auth !== null && auth.authorizationActive !== true
  const expectedConfirm = (destination || "PI").slice(0, 4).toUpperCase()

  /**
   * Server quote. Callers must have confirmed active authorization first; the
   * server (gh_earnings_quote_withdrawal) still enforces it independently.
   */
  const runQuote = async (): Promise<boolean> => {
    if (amountPi <= 0) {
      setMsg("Enter an amount to withdraw.")
      return false
    }
    const seq = ++quoteSeq.current
    setQuoting(true)
    setMsg(null)
    setQuote(null)
    try {
      const amountAtomic = floorToAtomic(amountPi)
      const res = await apiRequest<{
        ok?: boolean
        error?: string
        message?: string
        grossPi?: number
        feePi?: number
        netPi?: number
        grossAtomic?: number
        feeAtomic?: number
        netAtomic?: number
        recipientUsername?: string | null
        availableAtomic?: number
        minPayoutAtomic?: number
        maxSinglePayoutAtomic?: number
      }>("/api/economy/earnings/quote", {
        method: "POST",
        body: { amountAtomic },
        timeoutMs: 20_000,
      })
      if (seq !== quoteSeq.current) return false
      const body = res.data
      if (!res.ok || !body?.ok) {
        const code = body?.error || res.code || ""
        if (code === "WALLET_AUTHORIZATION_REQUIRED") {
          // Authorization changed server-side (e.g. revoked in another tab): re-check from the database.
          setConsentDone(false)
          await loadAuth()
          setMsg("Your wallet authorization is no longer active. Please authorize again.")
        } else {
          setMsg(humanizeApiError(code, body?.message, body ?? undefined))
        }
        return false
      }
      const grossAtomic = typeof body.grossAtomic === "number" ? body.grossAtomic : amountAtomic
      const gross = typeof body.grossPi === "number" ? body.grossPi : atomicToPi(grossAtomic)
      const fee =
        typeof body.feePi === "number"
          ? body.feePi
          : typeof body.feeAtomic === "number"
            ? atomicToPi(body.feeAtomic)
            : feePreview?.fee ?? 0
      const net =
        typeof body.netPi === "number"
          ? body.netPi
          : typeof body.netAtomic === "number"
            ? atomicToPi(body.netAtomic)
            : feePreview?.net ?? 0
      setQuote({
        amountAtomic,
        gross,
        fee,
        net,
        recipientUsername: body.recipientUsername || destination,
      })
      return true
    } catch {
      if (seq === quoteSeq.current) setMsg("Could not load the fee quote. Please try again.")
      return false
    } finally {
      if (seq === quoteSeq.current) setQuoting(false)
    }
  }

  /** Quote entry point: re-verifies authorization from the database before asking for a quote. */
  const onQuote = async (): Promise<boolean> => {
    if (quoting || authorizing) return false
    const active = auth?.authorizationActive === true ? await loadAuth() : false
    if (!active) {
      setMsg("Authorize your Pi wallet first. No quote was requested.")
      return false
    }
    return runQuote()
  }

  const onAuthorize = async (): Promise<boolean> => {
    if (authorizing) return false
    if (!consentChecked) {
      setConsentError({ message: "Tick the consent box to allow GreenHaven to send Pi to your linked Pi wallet.", retryable: true })
      return false
    }
    setAuthorizing(true)
    setMsg(null)
    setConsentError(null)
    try {
      const result = await requestPiWalletConsent()
      if (!result.ok) {
        setConsentError({ message: result.message, retryable: result.retryable })
        await loadAuth()
        return false
      }
      setAuth({
        authorizationActive: true,
        mappedUsername: result.status.mappedUsername || destination,
        hasMapping: true,
        piAppUid: result.status.authorizedPiAppUid || null,
        piWalletAddress: result.status.piWalletAddress || null,
        walletAddressSource: result.status.walletAddressSource || null,
        walletAddressVerifiedAt: result.status.walletAddressVerifiedAt || null,
        uidMatches: result.status.uidMatchesAuthorization === true,
      })
      setConsentDone(true)
      try {
        window.dispatchEvent(new CustomEvent("ghc:toast", {
          detail: { message: "Pi wallet authorized for withdrawals", type: "success" },
        }))
      } catch { /* */ }
      return true
    } finally {
      setAuthorizing(false)
    }
  }

  /** Authorize, quote, then advance to the PIN stage without reopening the sheet. */
  const onAuthorizeAndContinue = async () => {
    const ok = await onAuthorize()
    if (ok) {
      const quoted = await runQuote()
      if (quoted) {
        setWithdrawalStep("pin")
        setMsg("Enter your six-digit withdrawal PIN to continue.")
      }
    }
  }

  const continueFromAmount = async () => {
    if (amountPi <= 0 || !parsedAmount.ok || overBalance) {
      setMsg(amountError || (overBalance ? `You can withdraw up to ${formatPi(maxPi)} π.` : "Enter a valid Pi amount."))
      return
    }
    if (needsConsent || auth?.authorizationActive !== true) {
      setMsg("Authorize your linked Pi wallet below before continuing.")
      return
    }
    // Check the server-side Testnet payout worker before asking for a PIN.
    // This prevents users entering a PIN for a rail whose executor/secrets are absent.
    try {
      const readiness = await fetchWithTimeout("/api/economy/earnings/withdrawals/readiness", {
        credentials: "include", cache: "no-store", headers: { Accept: "application/json" }, timeoutMs: 15_000,
      })
      const state = await readiness.json().catch(() => null) as { ok?: boolean; ready?: boolean; error?: string } | null
      if (!readiness.ok || state?.ready !== true) {
        setMsg(humanizeApiError(state?.error || (readiness.status === 401 ? "AUTH_REQUIRED" : "PAYOUT_SERVICE_UNAVAILABLE")))
        return
      }
    } catch {
      setMsg("Could not verify Pi Testnet payout readiness. No withdrawal was started; try again when online.")
      return
    }
    const quoted = await onQuote()
    if (quoted) {
      setWithdrawalStep("pin")
      setMsg("Enter your six-digit withdrawal PIN to continue.")
    }
  }

  const continueFromPin = () => {
    if (!/^\d{6}$/.test(pinInput)) {
      setMsg("Enter all six digits of your withdrawal PIN.")
      return
    }
    setPinConfirmInput("")
    setMsg("Re-enter your six-digit PIN to confirm this withdrawal.")
    setWithdrawalStep("pin-confirm")
  }

  const verifyPinAndReview = async () => {
    if (pinBusy || pinInFlightRef.current) return
    if (!/^\d{6}$/.test(pinConfirmInput)) {
      setMsg("Re-enter all six digits of your withdrawal PIN.")
      return
    }
    if (pinInput !== pinConfirmInput) {
      setPinConfirmInput("")
      setMsg("The PIN entries do not match. Please enter the confirmation PIN again.")
      return
    }
    if (pinConfigured !== true) {
      setMsg("Your withdrawal PIN could not be confirmed. Set up or refresh Wallet Security & PIN first.")
      return
    }
    if (amountPi <= 0 || floorToAtomic(amountPi) <= 0 || !quote || quote.amountAtomic !== floorToAtomic(amountPi)) {
      setWithdrawalStep("amount")
      setMsg("The withdrawal quote has changed. Review your amount again.")
      return
    }
    const amountAtomic = floorToAtomic(amountPi)
    let pinIntent = intentRef.current
    if (!pinIntent || pinIntent.amountAtomic !== amountAtomic) {
      const nonce = secureUUID()
      pinIntent = { amountAtomic, key: `sheet-payout:${nonce}` }
      intentRef.current = pinIntent
    }
    pinInFlightRef.current = true
    setPinBusy(true)
    setMsg(null)
    try {
      const vRes = await fetchWithTimeout("/api/identity/withdrawal-pin", {
        method: "POST",
        timeoutMs: 20_000,
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", pin: pinConfirmInput, bindKey: pinIntent.key }),
        cache: "no-store",
      })
      const vBody = (await vRes.json().catch(() => null)) as { ok?: boolean; error?: string; pinProof?: string } | null
      if (!vRes.ok || !vBody?.ok || !vBody.pinProof) {
        setMsg(
          vBody?.error === "PIN_LOCKED" ? "PIN locked after too many attempts. Try again later."
            : vBody?.error === "PIN_COOLDOWN" ? "Withdrawals are paused for 24 hours after a PIN reset, for your protection."
            : vBody?.error === "PIN_INVALID" ? "Incorrect withdrawal PIN."
            : vBody?.error === "PIN_NOT_CONFIGURED" ? "No withdrawal PIN is set yet. Create one in Security & PIN."
            : vBody?.error === "PIN_PROOF_SECRET_MISSING" ? "Withdrawals are temporarily unavailable because the server-side PIN signing key is not configured. Your funds are unchanged."
            : vRes.status === 429 || vBody?.error === "RATE_LIMITED" ? "Too many attempts. Wait a minute and try again."
            : vRes.status === 401 && vBody?.error === "AUTH_REQUIRED" ? "Your session expired. Sign in again."
            : `PIN verification is temporarily unavailable. Nothing was changed; try again shortly.${vBody?.error ? ` (ref: ${vBody.error})` : ""}`,
        )
        return
      }
      // Store only the short-lived, amount-bound proof; never retain the raw PIN.
      setPinProofValue(String(vBody.pinProof))
      setPinInput("")
      setPinConfirmInput("")
      setShowPin(false)
      setWithdrawalStep("review")
      setMsg("PIN confirmed. Review the fee and destination, then confirm your withdrawal.")
    } catch {
      setMsg("Could not verify your PIN. Nothing was changed; please try again.")
    } finally {
      pinInFlightRef.current = false
      setPinBusy(false)
    }
  }

  const onSubmit = async () => {
    if (submitting || submitInFlightRef.current) return
    if (needsConsent || auth?.authorizationActive !== true) {
      setMsg("Authorize your Pi wallet first. No withdrawal was started.")
      setWithdrawalStep("amount")
      return
    }
    if (!quote || quote.amountAtomic !== floorToAtomic(amountPi)) {
      setWithdrawalStep("amount")
      setMsg("The quote has expired. Review your amount again before confirming.")
      return
    }
    if (!pinProofValue) {
      setWithdrawalStep("pin")
      setMsg("Confirm your withdrawal PIN before submitting.")
      return
    }
    if (amountPi <= 0 || floorToAtomic(amountPi) <= 0) {
      setWithdrawalStep("amount")
      setMsg("Enter a valid amount.")
      return
    }
    const pinProof = pinProofValue
    const amountAtomic = floorToAtomic(amountPi)
    if (amountAtomic <= 0) {
      setMsg("Amount too small.")
      return
    }
    submitInFlightRef.current = true
    setSubmitting(true)
    setMsg(null)
    try {
      let intent = intentRef.current
      if (!intent || intent.amountAtomic !== amountAtomic) {
        const nonce =
          secureUUID()
        intent = { amountAtomic, key: `sheet-payout:${nonce}` }
        intentRef.current = intent
      }
      const res = await apiRequest<{
        ok?: boolean
        error?: string
        message?: string
        requestId?: string
        status?: string
      }>("/api/economy/earnings/withdrawals", {
        method: "POST",
        body: { amountAtomic, idempotencyKey: intent.key, pinProof },
        timeoutMs: 25_000,
      })
      const body = res.data
      if (!res.ok || !body?.ok) {
        const code = body?.error || res.code || ""
        if (code === "WALLET_AUTHORIZATION_REQUIRED") {
          setConsentDone(false)
          await loadAuth()
          setMsg("Your wallet authorization is no longer active. Please authorize again.")
        } else if (code === "PIN_PROOF_REQUIRED") {
          setPinProofValue("")
          setWithdrawalStep("pin")
          setMsg("Your PIN confirmation expired. Please enter and confirm your PIN again.")
        } else if (code === "PI_EARNINGS_PAYOUT_REQUESTS_DISABLED") {
          setMsg("Withdrawal requests are not enabled on this deployment yet. No transfer started.")
        } else {
          setMsg(humanizeApiError(code, body?.message))
        }
        return
      }
      intentRef.current = null
      setPinInput("")
      setPinConfirmInput("")
      setPinProofValue("")
      setShowPin(false)
      let finalMsg =
        "Withdrawal request accepted. Your Pi is reserved while the payout is processed."
      let terminalOutcome = false
      if (body.requestId) {
        setMsg("Request accepted. Sending your Pi…")
        const run = await apiRequest<{ ok?: boolean; status?: string; error?: string; retryable?: boolean; diagnosticCode?: string; requestId?: string; reservationReleased?: boolean }>(
          "/api/economy/earnings/withdrawals/process",
          { method: "POST", body: { requestId: body.requestId }, timeoutMs: 90_000 },
        )
        const r = run.data
        if (r?.ok && r.status === "paid") {
          terminalOutcome = true
          finalMsg = "Withdrawal complete. Your Pi has been sent to your wallet."
          // RUN524: Pi confirmed the payout (status "paid"); make it unmistakable.
          const sentPi = atomicToPi(floorToAtomic(amountPi))
          celebrate({
            kind: "withdrawal",
            key: `withdrawal:${String(body.requestId)}`,
            amountValue: sentPi > 0 ? sentPi : undefined,
            amountUnit: "π",
            amountDecimals: 4,
            detail: `Reference ${String(body.requestId).slice(0, 8)}`,
          })
        } else if (r?.ok && r.status === "released") {
          terminalOutcome = true
          finalMsg = "The payout was cancelled and your Pi was returned to your available balance."
        } else if (r?.error === "PI_EARNINGS_AUTO_EXECUTE_DISABLED") {
          finalMsg = "Request accepted. Automatic payout is not switched on for this deployment yet, so your Pi stays reserved."
        } else if (r?.error === "PI_SERVER_CREDENTIALS_MISSING") {
          finalMsg = "Request accepted, but the payout wallet is not configured yet. Your Pi stays reserved; use 'Check for releasable requests' to return it."
        } else if (r?.error === "UNRELATED_INCOMPLETE_A2U_REQUIRES_OPERATOR_REVIEW" && r.reservationReleased === true) {
          terminalOutcome = true
          finalMsg = "A previous Pi app-wallet payout is still being reconciled, so this withdrawal could not start. Nothing was sent and your Pi was returned to your available balance. Please try again later."
        } else if (r?.error === "UNRELATED_INCOMPLETE_A2U_REQUIRES_OPERATOR_REVIEW") {
          finalMsg = "A previous Pi app-wallet payout is still incomplete and must be reconciled before another transfer can start. Your request remains safely reserved; no duplicate transfer was created."
        } else if (r?.error === "PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION") {
          finalMsg = "This withdrawal already had an ambiguous Pi provider attempt. It is locked for operator reconciliation; GreenHaven will not create a replacement transfer or release the reservation without authoritative Pi evidence."
        } else if (r?.error === "PI_EARNINGS_PROVIDER_NOT_REACHED" && r.reservationReleased === true) {
          terminalOutcome = true
          const diagnostic = String(r.diagnosticCode || "")
          if (/MISSING_SCOPE/.test(diagnostic)) {
            // Pi rejected A2U creation because the recipient wallet_address scope
            // was not recognized for this exact Testnet app identity. The server
            // has released the unstarted reservation; require a fresh explicit
            // consent instead of continuing to show a stale green authorization.
            setAuth((current) => current ? { ...current, authorizationActive: false, reason: "PI_WALLET_SCOPE_NOT_GRANTED" } : current)
            setConsentDone(false)
            setWithdrawalStep("amount")
            setPinProofValue("")
            setPinInput("")
            setPinConfirmInput("")
            finalMsg = "Pi rejected this payout because wallet-address permission is missing for the Testnet app that created the request. Your Pi was returned to Available; nothing was sent. Re-authorize the linked wallet below. If Pi still rejects it, the Testnet Pi Client ID, Server API Key and app wallet must all belong to the same Testnet Developer Portal app. Mainnet withdrawals remain disabled."
          } else {
            finalMsg = `The withdrawal failed before Pi sent anything, and your Pi was returned to your available balance. You can start a new withdrawal when you are ready.${/USER_NOT_FOUND/.test(diagnostic) ? " Pi did not recognise your Pi account for this app: open GreenHaven in the Pi Browser, sign in with Pi again and allow the payments and wallet permissions first." : ""}${diagnostic ? ` Reference: ${diagnostic}` : ""}`
          }
        } else if (r?.error === "PI_EARNINGS_PROVIDER_NOT_REACHED" && /USER_NOT_FOUND/.test(String(r.diagnosticCode || ""))) {
          finalMsg = `Pi did not recognise your Pi account for this app, so nothing was sent. Your Pi is still reserved and safe. Open GreenHaven in the Pi Browser, sign in with Pi again and allow the payments and wallet permissions, then retry. Reference: ${r.diagnosticCode}`
        } else if (r?.error === "PI_EARNINGS_PROVIDER_NOT_REACHED") {
          finalMsg = `The payout could not start, and Pi was not asked to send anything. Your Pi is still reserved and safe, and you can retry in a moment.${r.diagnosticCode ? ` Reference: ${r.diagnosticCode}` : ""}`
        } else if (r?.error === "PI_EARNINGS_EXECUTION_UNCERTAIN") {
          finalMsg = `Pi has not confirmed this payout yet. Your reserved Pi remains protected; do not create another withdrawal while this request is unresolved.${r.diagnosticCode ? ` Reference: ${r.diagnosticCode}` : r.requestId ? ` Reference: ${r.requestId.slice(0, 8)}` : ""}`
        } else {
          finalMsg = "Request accepted. The payout is still being confirmed; your Pi stays reserved until Pi confirms the result. Do not submit another withdrawal while it is unresolved."
        }
      }
      setMsg(finalMsg)
      try {
        window.dispatchEvent(new CustomEvent("ghc:earnings-refresh"))
        window.dispatchEvent(new CustomEvent("ghc:wallet-refresh"))
        window.dispatchEvent(
          new CustomEvent("ghc:toast", {
            detail: { message: finalMsg, type: finalMsg.startsWith("Withdrawal complete") ? "success" : "info" },
          }),
        )
      } catch { /* */ }
      // Refresh wallet state for every accepted request, but keep the sheet open for
      // pending/uncertain outcomes so the user can read the status and next steps.
      if (terminalOutcome) onCompleted?.()
    } catch {
      setMsg("The withdrawal outcome could not be confirmed because the connection failed. A request may already exist; do not submit another withdrawal yet. Check Wallet → History and retry the status refresh. Your funds remain protected until the server reconciles the request.")
    } finally {
      submitInFlightRef.current = false
      setSubmitting(false)
    }
  }

  const dialogRef = useDialogA11y<HTMLDivElement>(open, onClose)
  if (!open) return null

  const onReturnReserved = async () => {
    if (releasingReserved || releaseInFlightRef.current) return
    releaseInFlightRef.current = true
    setReleasingReserved(true)
    setReleaseNote(null)
    try {
      const result = await releaseReservedPi()
      if (result.ok && result.released > 0) {
        setReleaseNote(`${result.released} incomplete withdrawal(s) returned to Available.`)
        emitWalletBalanceRefresh()
        // Parent should re-seed available; soft nudge via event is enough.
      } else if (result.ok) {
        setReleaseNote(result.message || "No incomplete reservation was eligible to release yet.")
      } else {
        setReleaseNote(result.message)
      }
    } catch {
      setReleaseNote("Could not reach the server to return reserved π. Try again.")
    } finally {
      releaseInFlightRef.current = false
      setReleasingReserved(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[240] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      ref={dialogRef} tabIndex={-1} role="dialog"
      aria-modal="true"
      aria-label="Withdraw Pi"
      data-pi-withdraw-sheet
      data-phase4-withdraw-stable="1"
      onClick={(e) => {
        // Only backdrop closes; never close when interacting with the sheet (keyboard, inputs).
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        className="gh-wsheet relative z-[1] flex h-[min(92dvh,900px)] max-h-[calc(100dvh_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-card shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="gh-wsheet-head flex items-center justify-between border-b border-border/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="gh-wsheet-badge flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-black text-white">
              π
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">Withdraw Pi</p>
              <p className="text-[11px] text-muted-foreground">
                {destination ? `To @${destination}` : "Linked Pi wallet"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="gh-hit-44 inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label="Close withdraw"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-border/40 px-4 py-2.5">
          <ol className="gh-wsteps grid grid-cols-4 gap-1 text-center text-[10px] font-bold uppercase tracking-wide" aria-label="Withdrawal steps">
            {[{ id: "amount", label: "Amount" }, { id: "pin", label: "PIN" }, { id: "pin-confirm", label: "Confirm PIN" }, { id: "review", label: "Review" }].map((item, index) => {
              const order = ["amount", "pin", "pin-confirm", "review"].indexOf(withdrawalStep)
              const active = order === index
              const done = order > index
              return <li key={item.id} data-state={active ? "active" : done ? "done" : "todo"} className={`gh-wstep rounded-lg px-1.5 py-2 ${active ? "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200" : done ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`} aria-current={active ? "step" : undefined}><span className="gh-wstep-dot" aria-hidden>{done ? <Check className="h-3 w-3" strokeWidth={3} /> : index + 1}</span><span className="gh-wstep-label">{item.label}</span><span className="sr-only">{done ? " (completed)" : ""}</span></li>
            })}
          </ol>
        </div>
        <div ref={bodyScrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" style={{ WebkitOverflowScrolling: "touch" }}>
          <div className={withdrawalStep === "amount" ? "space-y-2" : "hidden"}>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Amount</span>
              <button
                type="button"
                className="font-semibold text-violet-700 dark:text-violet-300"
                onClick={() => {
                  amountTouchedRef.current = true
                  setAmountStr(maxPi > 0 ? atomicToPiString(floorToAtomic(maxPi)) : "")
                  setQuote(null)
                  setPinProofValue("")
                  intentRef.current = null
                }}
                aria-label={`Use maximum available ${formatPi(maxPi)} Pi`}
              >
                Max · {formatPi(maxPi)} π
              </button>
            </div>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={amountStr}
              onChange={(e) => {
                amountTouchedRef.current = true
                // Digits and one decimal separator only. "," from comma-decimal keypads is read as the
                // decimal point (never dropped, which turned 1,5 into 15). Avoids type=number quirks.
                const cleaned = sanitizeAmountInput(e.target.value, 7)
                setAmountStr(cleaned)
                setQuote(null)
                setPinProofValue("")
                intentRef.current = null
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault()
              }}
              className="mt-1.5 w-full rounded-2xl border border-border/70 bg-background px-4 py-3 text-lg font-bold tabular-nums text-foreground outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="0.00"
              aria-label="Withdrawal amount in Pi"
              aria-invalid={amountError || overBalance ? true : undefined}
            />
            {amountError || overBalance ? (
              <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400" role="alert">
                {amountError ?? `You can withdraw up to ${formatPi(maxPi)} π. The amount will be capped.`}
              </p>
            ) : null}
          </div>

          {(withdrawalStep === "amount" || withdrawalStep === "review") ? (
            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
              <button type="button" onClick={() => setShowRecovery((value) => !value)} className="flex min-h-9 w-full items-center justify-between gap-2 text-left text-[11px] font-semibold text-foreground">
                <span>Have a previous Pi withdrawal stuck as reserved?</span><span aria-hidden>{showRecovery ? "−" : "+"}</span>
              </button>
              {showRecovery ? (
                <div className="space-y-2 pb-2 text-[11px] leading-relaxed text-muted-foreground">
                  <p>If a previous attempt never reached Pi, ask the server to release only a request that has no provider payment attempt. Requests with an uncertain Pi payment remain protected for reconciliation.</p>
                  <button type="button" onClick={() => void onReturnReserved()} disabled={releasingReserved} className="min-h-10 w-full rounded-full bg-amber-600 px-4 text-[11px] font-bold text-white disabled:opacity-60">{releasingReserved ? "Checking reserved requests…" : "Check and return safely releasable Pi"}</button>
                  {releaseNote ? <p role="status" className="rounded-lg bg-background px-2.5 py-2">{releaseNote}</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {withdrawalStep === "review" && (feePreview || quote) && (
            <div className="rounded-2xl border border-border/60 bg-muted/30 px-3 py-3 text-[12px]">
              <p className="font-semibold text-foreground" title="Fee estimate only. Funds are reserved only after you confirm with your PIN.">Review</p>

              <div className="mt-2 space-y-1 text-muted-foreground">
                <p className="flex justify-between">
                  <span>Gross</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatPi(quote?.gross ?? feePreview!.gross)} π
                  </span>
                </p>
                <p className="flex justify-between">
                  <span>Fee (3%)</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatPi(quote?.fee ?? feePreview!.fee)} π
                  </span>
                </p>
                <p className="flex justify-between border-t border-border/40 pt-1">
                  <span>You receive</span>
                  <span className="font-bold tabular-nums text-violet-700 dark:text-violet-300">
                    {formatPi(quote?.net ?? feePreview!.net)} π
                  </span>
                </p>
                <p className="pt-1 text-[11px]">
                  Destination: @
                  {quote?.recipientUsername || destination || "linked Pi wallet"} (from your Pi sign-in)
                </p>
              </div>
            </div>
          )}

          {withdrawalStep === "amount" && authLoading ? (
            <p className="flex items-center gap-2 text-[12px] text-muted-foreground" role="status" aria-live="polite">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking payout consent…
            </p>
          ) : withdrawalStep === "amount" && needsConsent ? (
            <>
          {/* Identity map: GreenHaven account vs linked Pi wallet */}
          <div className="rounded-lg border border-violet-100 bg-violet-50/60 px-3 py-2 text-xs text-violet-900 space-y-1" role="group" aria-label="Withdrawal identity details">
            <p className="font-medium text-violet-950">Identity for this withdrawal</p>
            <p>GreenHaven session: signed-in account (server verified)</p>
            <p>
              Linked Pi username:{" "}
              <span className="font-medium">@{destination || "not linked yet"}</span>
              {auth?.hasMapping === false ? " — mapping required before authorization" : ""}
            </p>
            {auth?.piAppUid ? (
              <p className="font-mono text-[10px] text-violet-800/80 break-all">
                Pi app UID (linked): {String(auth.piAppUid).slice(0, 8)}…{String(auth.piAppUid).slice(-4)}
              </p>
            ) : null}
            {auth?.piWalletAddress ? (
              <p className="font-mono text-[10px] text-violet-800/80 break-all">
                Pi wallet address ({auth.walletAddressSource === "provider_payment" ? "provider-confirmed" : auth.walletAddressSource === "platform_api" ? "Pi API verified" : "Pi SDK-reported"}): {String(auth.piWalletAddress).slice(0, 7)}…{String(auth.piWalletAddress).slice(-6)}
              </p>
            ) : auth?.authorizationActive ? (
              <p className="text-[10px] text-violet-800/80">
                Wallet permission verified. Pi confirms your payout address when the transfer is created; nothing is sent to an unconfirmed address.
              </p>
            ) : null}
            <p>
              Authorization:{" "}
              {authLoading
                ? "checking…"
                : auth?.authorizationActive
                  ? "active for this linked identity"
                  : "not active — complete consent below"}
            </p>
            <p className="text-violet-800/90">
              GreenHaven binds the Pi SDK wallet-address scope to your server-verified app-specific identity. Before signing or submitting an A2U transfer, GreenHaven compares Pi's actual payment `to_address` with this address. A2U itself is routed by Pi UID; the public address is never typed or changed here.
            </p>
          </div>

<div className="rounded-2xl border border-violet-300/70 bg-violet-50/90 px-3 py-3 dark:border-violet-800 dark:bg-violet-950/40" data-wallet-consent-dialog aria-busy={authorizing}>
              {auth?.reason === "PAYOUT_CONSENT_REFRESH_REQUIRED" ? (
                <p className="mb-2 rounded-lg bg-amber-100/80 px-2.5 py-1.5 text-[11px] font-medium text-amber-950 dark:bg-amber-950/50 dark:text-amber-100" role="status" data-payout-consent-refresh>
                  GreenHaven was upgraded. Please authorize Pi payouts once more. Your balance is unchanged.
                </p>
              ) : null}
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-violet-950 dark:text-violet-100">
                <ShieldCheck className="h-4 w-4" /> Authorize your Pi wallet for withdrawals
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-violet-900/90 dark:text-violet-100/85">
                GreenHaven needs your explicit Pi authentication, wallet-address permission and consent to bind the Pi wallet returned by Pi to your linked account
                {destination ? ` (@${destination})` : ""}. You will be asked to confirm with Pi. Only your linked Pi identity can be authorized.
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-violet-900/90 dark:text-violet-100/85">
                A 3% platform fee applies to each withdrawal; you receive the remaining 97%.
              </p>
              <label className="mt-3 flex min-h-12 w-full cursor-pointer items-start gap-3 rounded-xl border border-violet-300/80 bg-white/70 px-3 py-3 text-[13px] leading-relaxed text-violet-950 transition-colors hover:bg-white focus-within:outline-none focus-within:ring-2 focus-within:ring-violet-500 focus-within:ring-offset-2 dark:border-violet-700 dark:bg-violet-950/50 dark:text-violet-100">
                <input
                  type="checkbox"
                  className="mt-0.5 h-6 w-6 min-h-6 min-w-6 shrink-0 cursor-pointer rounded-md border-2 border-violet-500 accent-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  aria-label="I authorize GreenHaven to send eligible Pi earnings to my linked Pi account"
                />
                <span className="flex-1">
                  I authorize GreenHaven to send eligible Pi earnings to my linked Pi account; GreenHaven will verify the provider payment destination against the wallet address returned by Pi before submission
                  {destination ? ` (@${destination})` : ""}.
                </span>
              </label>
              {consentError ? (
                <p className="mt-2 rounded-lg bg-amber-100/80 px-2.5 py-1.5 text-[11px] font-medium text-amber-950 dark:bg-amber-950/50 dark:text-amber-100" role="alert">
                  {consentError.message}
                </p>
              ) : null}
              <button
                type="button"
                disabled={authorizing || authLoading || !consentChecked || auth?.hasMapping !== true}
                aria-busy={authorizing}
                onClick={() => void onAuthorizeAndContinue()}
                className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full bg-violet-700 px-4 text-[14px] font-bold text-white disabled:opacity-50"
              >
                {authorizing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Waiting for Pi…
                  </>
                ) : consentError?.retryable ? (
                  "Try again"
                ) : (
                  "Authorize & continue"
                )}
              </button>
              {auth?.hasMapping !== true ? (
                <p className="mt-2 text-[11px] text-violet-900/90 dark:text-violet-100/85">
                  Sign in with Pi first so GreenHaven can link your Pi identity.
                </p>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                disabled={authorizing}
                className="mt-2 flex min-h-10 w-full items-center justify-center rounded-full text-[12px] font-semibold text-violet-900 hover:bg-violet-100 disabled:opacity-50 dark:text-violet-100 dark:hover:bg-violet-900/40"
              >
                Cancel
              </button>
            </div>
            </>
          ) : (
            <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
              <Wallet className="h-3.5 w-3.5" /> {consentDone ? "Wallet authorized. " : ""}Payouts authorized for @{destination || "your Pi wallet"}
            </p>
          )}

          {!needsConsent && withdrawalStep !== "amount" && (
            <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/20 p-3">
              {withdrawalStep === "pin" ? (
                <>
                  <div>
                    <p className="text-sm font-bold text-foreground">Enter withdrawal PIN</p>
                    <label htmlFor="withdrawal-pin" className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">Use the six-digit PIN you created in Wallet Security. This is separate from your login password.</label>
                    <p id="withdraw-pin-hint" className="sr-only">Enter six numeric digits.</p>
                  </div>
                  {pinStatusError ? <p id="withdraw-pin-status-error" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="alert">{pinStatusError}</p> : null}
                  {pinConfigured === false ? (
                    <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-3 text-[12px] text-violet-950 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-100" role="status">
                      <p className="font-semibold">Set up your withdrawal PIN first</p>
                      <p className="text-[11px] leading-relaxed">Create your PIN in Wallet → Security &amp; PIN, then return to withdraw.</p>
                      {onSetupPin ? <button type="button" onClick={onSetupPin} className="min-h-10 w-full rounded-full bg-violet-700 px-4 text-[12px] font-bold text-white">Go to Security &amp; PIN</button> : null}
                    </div>
                  ) : (
                    <div className="relative">
                      <input id="withdrawal-pin" type={showPin ? "text" : "password"} inputMode="numeric" minLength={6} maxLength={6} required autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full rounded-2xl border border-border/70 bg-background py-3 pl-4 pr-12 text-base font-semibold tracking-[0.35em] text-foreground outline-none focus:border-violet-500" placeholder="••••••" aria-label="Enter withdrawal PIN" aria-describedby={pinStatusError ? "withdraw-pin-hint withdraw-pin-status-error" : "withdraw-pin-hint"} pattern="[0-9]{6}" aria-invalid={pinInput.length > 0 && pinInput.length !== 6} />
                      <button type="button" onClick={() => setShowPin((v) => !v)} className="gh-hit-44 absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted" aria-label={showPin ? "Hide PIN" : "Show PIN"} aria-controls="withdrawal-pin" aria-pressed={showPin}>{showPin ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                    </div>
                  )}
                  {pinConfigured === true ? <PinRecoveryPanel onPinReset={() => { setPinInput(""); setPinConfirmInput(""); setPinProofValue(""); setMsg("PIN reset. Set a new PIN in Wallet Security before continuing.") }} /> : null}
                </>
              ) : withdrawalStep === "pin-confirm" ? (
                <>
                  <div>
                    <p className="text-sm font-bold text-foreground">Confirm your withdrawal PIN</p>
                    <label htmlFor="withdrawal-pin-confirm" className="mt-1 block text-[11px] text-muted-foreground">Re-enter the same six digits. Your PIN is checked securely before the final review.</label>
                  </div>
                  <div className="relative">
                    <input id="withdrawal-pin-confirm" type={showPin ? "text" : "password"} inputMode="numeric" minLength={6} maxLength={6} required autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" value={pinConfirmInput} onChange={(e) => setPinConfirmInput(e.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full rounded-2xl border border-border/70 bg-background py-3 pl-4 pr-12 text-base font-semibold tracking-[0.35em] text-foreground outline-none focus:border-violet-500" placeholder="••••••" aria-label="Confirm withdrawal PIN" pattern="[0-9]{6}" aria-invalid={pinConfirmInput.length > 0 && pinConfirmInput.length !== 6} />
                    <button type="button" onClick={() => setShowPin((v) => !v)} className="gh-hit-44 absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted" aria-label={showPin ? "Hide PIN" : "Show PIN"} aria-controls="withdrawal-pin-confirm" aria-pressed={showPin}>{showPin ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-3 py-3 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" role="status">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <div><p className="text-sm font-bold">PIN confirmed</p><p className="mt-0.5 text-[11px]">Your raw PIN has been cleared. Review the amount, fee and linked destination below.</p></div>
                </div>
              )}
            </div>
          )}

          {msg ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="status" aria-live="polite">
              {msg}
            </p>
          ) : null}
        </div>

        <div className="shrink-0 space-y-2 border-t border-border/60 bg-card px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,.04)]">
          {withdrawalStep === "amount" ? (
            <button type="button" disabled={quoting || authLoading || authorizing || amountPi <= 0 || overBalance || !parsedAmount.ok} aria-busy={quoting || authLoading || authorizing} onClick={() => void (needsConsent ? setMsg("Authorize your linked Pi wallet above, then continue.") : continueFromAmount())} className="flex min-h-12 w-full items-center justify-center rounded-full bg-violet-700 text-[15px] font-bold text-white shadow-sm disabled:opacity-50">
              {quoting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Getting fee quote…</> : needsConsent ? "Authorize wallet above" : "Continue to PIN"}
            </button>
          ) : withdrawalStep === "pin" ? (
            <button type="button" disabled={pinConfigured !== true || pinBusy || pinInput.length !== 6} onClick={continueFromPin} className="flex min-h-12 w-full items-center justify-center rounded-full bg-violet-700 text-[15px] font-bold text-white shadow-sm disabled:opacity-50">Continue</button>
          ) : withdrawalStep === "pin-confirm" ? (
            <button type="button" disabled={pinBusy || pinConfirmInput.length !== 6} aria-busy={pinBusy} onClick={() => void verifyPinAndReview()} className="flex min-h-12 w-full items-center justify-center rounded-full bg-violet-700 text-[15px] font-bold text-white shadow-sm disabled:opacity-50">{pinBusy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying PIN…</> : "Verify PIN & review"}</button>
          ) : (
            <button type="button" disabled={submitting || pinBusy || !pinProofValue || !quote || quote.amountAtomic !== floorToAtomic(amountPi)} aria-busy={submitting} onClick={() => void onSubmit()} className="flex min-h-12 w-full items-center justify-center rounded-full bg-violet-700 text-[15px] font-bold text-white shadow-sm disabled:opacity-50" data-testid="pi-withdraw-submit">
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting…</> : "Confirm withdrawal"}
            </button>
          )}
          {withdrawalStep !== "amount" ? <button type="button" disabled={submitting || pinBusy} onClick={() => { setMsg(null); if (withdrawalStep === "pin") { setPinInput(""); setWithdrawalStep("amount") } else if (withdrawalStep === "pin-confirm") { setPinConfirmInput(""); setWithdrawalStep("pin") } else { setPinProofValue(""); setPinInput(""); setPinConfirmInput(""); setWithdrawalStep("pin") } }} className="min-h-10 w-full rounded-full border border-border/70 bg-background text-[12px] font-semibold text-foreground disabled:opacity-50">Back</button> : null}
          <p className="text-center text-[10px] text-muted-foreground" aria-live="polite">Your Pi is reserved only after final confirmation. The transfer is complete only after Pi confirms payment.</p>
        </div>
      </div>
    </div>
  )
}