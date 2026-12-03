"use client"

/**
 * Soft-lock + PIN setup UI.
 * Protects the local device session after Pi authentication.
 * Does not replace Pi Network identity.
 */

import { useState, useCallback, useEffect, useRef } from "react"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import { BrandLogo } from "./brand-logo"
import { useSessionLock } from "@/contexts/session-lock-context"
import { PIN_MAX_LEN } from "@/lib/session-security"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react"

type Mode = "unlock" | "setup" | "confirm"

export function SessionLockGate({ children }: { children: React.ReactNode }) {
  const {
    isLocked,
    needsPinSetup,
    pinConfigured,
    unlockWithPin,
    configurePin,
    skipPinSetupForNow,
  } = useSessionLock()
  const { reinitialize } = usePiAuth()

  /**
   * CRITICAL: Never unmount children while PIN setup/lock is shown.
   * Unmounting drops GHCProvider/profile state and forced returning users
   * through registration after a successful PIN unlock (e.g. during Pi payment).
   * Keep the tree mounted and overlay the PIN UI instead.
   */
  const showPinSetup = needsPinSetup && !pinConfigured
  const showUnlock = isLocked && !showPinSetup

  return (
    <>
      <div
        className={
          showPinSetup || showUnlock
            ? "pointer-events-none invisible fixed inset-0 -z-10 h-0 w-0 overflow-hidden opacity-0"
            : "contents"
        }
        aria-hidden={showPinSetup || showUnlock}
      >
        {children}
      </div>

      {showPinSetup ? (
        <PinSheet
          mode="setup"
          title="Protect this device"
          subtitle="Set a PIN to protect access to this device."
          primaryLabel="Save PIN"
          onSubmit={async (pin) => {
            const r = await configurePin(pin)
            return r
          }}
          secondaryLabel="Set up later"
          onSecondary={skipPinSetupForNow}
        />
      ) : null}

      {showUnlock ? (
        <PinSheet
          mode="unlock"
          title="Unlock this device"
          subtitle={pinConfigured ? "Enter your device PIN to continue." : "Verify with Pi Network to continue."}
          primaryLabel={pinConfigured ? "Unlock device" : "Continue with Pi"}
          requiresPin={pinConfigured}
          onSubmit={async (pin) => {
            if (!pinConfigured) {
              // Re-auth with Pi without wiping identity / onboarding flags
              await reinitialize()
              return { ok: true }
            }
            return unlockWithPin(pin)
          }}
          secondaryLabel="Use Pi instead"
          onSecondary={() => {
            // Do not IdentityService.clear() — preserves onboarded profile after PIN unlock path
            void reinitialize().catch(() => {})
          }}
        />
      ) : null}
    </>
  )
}

function PinSheet({
  mode,
  title,
  subtitle,
  primaryLabel,
  onSubmit,
  requiresPin = true,
  secondaryLabel,
  onSecondary,
}: {
  mode: Mode | "unlock" | "setup"
  title: string
  subtitle: string
  primaryLabel: string
  onSubmit: (pin: string) => Promise<{ ok: boolean; error?: string }>
  requiresPin?: boolean
  secondaryLabel?: string
  onSecondary?: () => void
}) {
  const [pin, setPin] = useState("")
  const [confirmPin, setConfirmPin] = useState("")
  const [phase, setPhase] = useState<"enter" | "confirm">(
    mode === "setup" ? "enter" : "enter"
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pinVisible, setPinVisible] = useState(false)
  const autoSubmitValueRef = useRef("")
  const submitLockRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [phase])

  const activePin = phase === "confirm" ? confirmPin : pin
  const setActivePin = phase === "confirm" ? setConfirmPin : setPin

  const submit = useCallback(async () => {
    if (busy || submitLockRef.current) return
    if (mode === "setup" && phase === "enter") {
      if (pin.length !== PIN_MAX_LEN) {
        setError(`Enter exactly ${PIN_MAX_LEN} digits`)
        return
      }
      setPhase("confirm")
      setConfirmPin("")
      return
    }
    if (mode === "setup" && phase === "confirm") {
      if (confirmPin.length !== PIN_MAX_LEN) {
        setError(`Confirm all ${PIN_MAX_LEN} digits`)
        return
      }
      if (confirmPin !== pin) {
        setError("PINs do not match. Try again.")
        setPhase("enter")
        setPin("")
        setConfirmPin("")
        return
      }
    }
    const value = mode === "setup" ? pin : activePin
    if (mode === "unlock" && requiresPin && value.length !== PIN_MAX_LEN) {
      setError(`Enter exactly ${PIN_MAX_LEN} digits`)
      return
    }
    submitLockRef.current = true
    setPinVisible(false)
    setBusy(true)
    try {
      const result = await onSubmit(value)
      if (!result.ok) {
        setError(result.error || "Failed")
        setPin("")
        setConfirmPin("")
        setPhase("enter")
        setPinVisible(false)
      }
    } catch {
      setError("We could not complete verification. Check your connection and try again.")
      setPin("")
      setConfirmPin("")
      setPhase("enter")
      setPinVisible(false)
    } finally {
      setBusy(false)
      submitLockRef.current = false
    }
  }, [busy, mode, phase, pin, confirmPin, activePin, onSubmit, requiresPin])

  // Auto-submit unlock when max length reached
  useEffect(() => {
    if (mode !== "unlock" || !requiresPin) return
    if (pin.length !== PIN_MAX_LEN) {
      autoSubmitValueRef.current = ""
      return
    }
    if (autoSubmitValueRef.current === pin) return
    autoSubmitValueRef.current = pin
    void submit()
  }, [pin, mode, requiresPin, submit])

  const dialogRef = useDialogA11y<HTMLDivElement>(true)

  return (
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="gh-pin-sheet-title" className="relative flex min-h-dvh flex-col items-center justify-center overflow-y-auto overscroll-contain bg-[#050a08] px-5 py-5 sm:px-6 sm:py-7">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(16,185,129,0.12)_0%,transparent_58%)]" />
      <div className="relative z-10 my-auto flex w-full max-w-[22rem] flex-col items-center text-center">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-400/25">
          {mode === "setup" ? <ShieldCheck size={28} /> : <Lock size={28} />}
        </div>
        <BrandLogo onDark size="compact" className="mb-3 opacity-90" />
        <h1 id="gh-pin-sheet-title" className="text-xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-1.5 max-w-xs text-[12px] leading-relaxed text-white/55">{subtitle}</p>
        {mode === "setup" && phase === "confirm" ? (
          <p className="mt-2 text-[12px] font-semibold text-emerald-300/90">Confirm your PIN</p>
        ) : null}

        {/* Native device input: the operating system supplies the only keyboard. */}
        {requiresPin ? <label htmlFor="gh-device-pin" className="mt-6 block w-full text-left text-[11px] font-semibold tracking-wide text-white/65">
          {mode === "setup" && phase === "confirm" ? "Confirm device PIN" : mode === "setup" ? "Create device PIN" : "Device PIN"}
        </label> : null}
        {requiresPin ? <div className="relative mt-2 w-full">
          <input
            id="gh-device-pin"
            ref={inputRef}
            type={pinVisible ? "text" : "password"}
            inputMode="numeric"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            pattern="[0-9]*"
            minLength={PIN_MAX_LEN}
            maxLength={PIN_MAX_LEN}
            value={activePin}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9]/g, "").slice(0, PIN_MAX_LEN)
              setError(null)
              setActivePin(v)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                void submit()
              }
            }}
            className="h-[3.35rem] w-full rounded-xl border border-white/15 bg-white/[0.06] pl-4 pr-14 text-left text-lg font-semibold tracking-[0.38em] text-white outline-none transition placeholder:tracking-normal placeholder:text-sm placeholder:font-normal placeholder:text-white/30 focus:border-emerald-400/80 focus:ring-2 focus:ring-emerald-400/15"
            placeholder="Enter PIN"
            aria-describedby={error ? "gh-device-pin-error" : undefined}
            aria-invalid={Boolean(error)}
            required
            disabled={busy}
            autoCorrect="off"
            aria-label={mode === "setup" && phase === "confirm" ? "Confirm four-digit device PIN" : "Four-digit device PIN"}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => setPinVisible((visible) => !visible)}
            aria-label={pinVisible ? "Hide PIN" : "Show PIN"}
            aria-pressed={pinVisible}
            aria-controls="gh-device-pin"
            className="absolute inset-y-0 right-1 inline-flex w-11 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/5 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
          >
            {pinVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div> : <p className="mt-5 text-sm text-white/65">Continue securely with Pi Network.</p>}

        {error ? (
          <p id="gh-device-pin-error" className="mt-3 w-full text-left text-[12px] font-medium text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          disabled={busy || (requiresPin && activePin.length !== PIN_MAX_LEN)}
          aria-busy={busy}
          onClick={() => void submit()}
          className="mt-5 min-h-12 w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-950/25 transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050a08] disabled:opacity-55"
        >
          {busy ? "Please wait…" : primaryLabel}
        </button>

        {secondaryLabel && onSecondary ? (
          <button
            type="button"
            onClick={onSecondary}
            disabled={busy}
            className="mt-3 min-h-10 px-3 text-[12px] font-medium text-white/50 transition hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
          >
            {secondaryLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}

